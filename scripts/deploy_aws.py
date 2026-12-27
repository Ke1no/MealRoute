#!/usr/bin/env python3
"""Build and deploy MealRoute to ECS Express Mode. Default operation is offline."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = {
    "account": "123456789012",
    "region": "us-west-2",
    "cluster": "default",
    "service": "mealroute",
    "repository": "mealroute",
    "db_host": "mealroute.example.us-west-2.rds.amazonaws.com",
    "db_user": "mealroute_app",
    "password_secret_arn": "arn:aws:secretsmanager:us-west-2:123456789012:secret:mealroute-db-AbCdEf",
    "execution_role": "arn:aws:iam::123456789012:role/ecsTaskExecutionRole",
    "infrastructure_role": "arn:aws:iam::123456789012:role/ecsInfrastructureRoleForExpressServices",
    "subnets": ["subnet-0123456789abcdef0", "subnet-0123456789abcdef1"],
    "task_group": "sg-0123456789abcdef0",
}


def plan(cfg, update):
    if not isinstance(cfg, dict) or cfg.keys() != EXAMPLE.keys():
        raise ValueError("Use exactly the keys in --example. Never supply a raw password.")
    account, region = cfg["account"], cfg["region"]
    role = rf"arn:aws:iam::{account}:role/[\w+=,.@/-]+"
    patterns = {
        "account": r"[0-9]{12}", "region": r"[a-z]{2}-[a-z]+-[0-9]+",
        "cluster": r"[\w-]+", "service": r"[\w-]+", "repository": r"[a-z0-9][a-z0-9._/-]+",
        "db_host": rf"[a-z0-9-]+\.[a-z0-9-]+\.{region}\.rds\.amazonaws\.com",
        "db_user": r"[A-Za-z_]\w*",
        "password_secret_arn": rf"arn:aws:secretsmanager:{region}:{account}:secret:[\w/+=.@-]+-[A-Za-z0-9]{{6}}(:password::)?",
        "execution_role": role, "infrastructure_role": role, "task_group": r"sg-[0-9a-f]{8,17}",
    }
    for key, pattern in patterns.items():
        if not isinstance(cfg[key], str) or not re.fullmatch(pattern, cfg[key], re.ASCII):
            raise ValueError(f"Invalid {key}. Check the account, region and format in --example.")
    subnets = cfg["subnets"]
    if (not isinstance(subnets, list)
            or not all(isinstance(s, str) and re.fullmatch(r"subnet-[0-9a-f]{8,17}", s) for s in subnets)
            or len(set(subnets)) < 2):
        raise ValueError("Supply at least two distinct subnet IDs from different availability zones.")

    registry = f"{account}.dkr.ecr.{region}.amazonaws.com"
    image = f"{registry}/{cfg['repository']}:{uuid.uuid4().hex}"
    env = {
        "DATABASE_URL": cfg["db_host"], "DATABASE_USERNAME": cfg["db_user"],
        "DATABASE_PORT": "5432", "POSTGRES_DB": "onlineorder", "INIT_DB": "never",
        "SECURE_COOKIES": "true", "DB_SSLMODE": "require",
    }
    body = {
        "executionRoleArn": cfg["execution_role"],
        "healthCheckPath": "/health",
        "cpu": "512", "memory": "1024", "cpuArchitecture": "X86_64",
        "primaryContainer": {
            "image": image, "containerPort": 8080,
            "environment": [{"name": k, "value": v} for k, v in env.items()],
            "secrets": [{"name": "DATABASE_PASSWORD", "valueFrom": cfg["password_secret_arn"]}],
        },
        "networkConfiguration": {"subnets": subnets, "securityGroups": [cfg["task_group"]]},
        "scalingTarget": {"minTaskCount": 1, "maxTaskCount": 1},
    }
    if update:
        body["serviceArn"] = f"arn:aws:ecs:{region}:{account}:service/{cfg['cluster']}/{cfg['service']}"
    else:
        body.update(serviceName=cfg["service"], cluster=cfg["cluster"],
                    infrastructureRoleArn=cfg["infrastructure_role"])
    return body


def deploy(cfg, operation, body):
    aws = ["aws", "--region", cfg["region"], "--no-cli-pager", "--output", "json"]

    def query(*args):
        return json.loads(subprocess.check_output([*aws, *args]))

    if query("sts", "get-caller-identity")["Account"] != cfg["account"]:
        raise ValueError("AWS account mismatch. Check AWS_PROFILE.")
    db_id = cfg["db_host"].split(".")[0]
    db = query("rds", "describe-db-instances", "--db-instance-identifier", db_id)["DBInstances"][0]
    if (db["PubliclyAccessible"] or db["Engine"] != "postgres" or db["DBInstanceStatus"] != "available"
            or db["Endpoint"]["Address"] != cfg["db_host"] or db["Endpoint"]["Port"] != 5432):
        raise ValueError("Expected a private, available PostgreSQL RDS instance at the specified endpoint.")
    query("ecr", "describe-repositories", "--repository-names", cfg["repository"])
    if "serviceArn" in body:
        query("ecs", "describe-express-gateway-service", "--service-arn", body["serviceArn"])

    image = body["primaryContainer"]["image"]
    registry = image.split("/")[0]
    subprocess.run(["docker", "build", "--platform", "linux/amd64", "-t", image, "."], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory() as tmp:
        docker = ["docker", "--config", tmp]
        token = subprocess.check_output([*aws, "ecr", "get-login-password"])
        subprocess.run([*docker, "login", "--username", "AWS", "--password-stdin", registry],
                       input=token, check=True)
        subprocess.run([*docker, "push", image], check=True)

    print(f"Published {image}", flush=True)
    response = query("ecs", operation, "--cli-input-json", json.dumps(body))
    arn = response["service"]["serviceArn"]
    print(f"Service {arn}. Waiting for ECS. A timeout does not cancel deployment.", flush=True)
    subprocess.run([*aws, "ecs", "wait", "services-stable", "--cluster", cfg["cluster"],
                    "--services", cfg["service"]], check=True)
    service = query("ecs", "describe-express-gateway-service", "--service-arn", arn)["service"]
    revisions = service.get("activeConfigurations", [])
    if len(revisions) != 1 or revisions[0]["primaryContainer"]["image"] != image:
        raise ValueError("New image is not the sole active revision. Inspect deployment events before retrying.")
    endpoint = revisions[0]["ingressPaths"][0]["endpoint"]
    url = "https://" + endpoint.removeprefix("https://").rstrip("/")
    print(f"Testing {url}", flush=True)
    with urllib.request.urlopen(url + "/health", timeout=15) as response:
        if response.status != 200 or json.load(response).get("status") != "ok":
            raise ValueError("Unexpected /health result.")
    with urllib.request.urlopen(url + "/api/restaurants/menu", timeout=15) as response:
        if response.status != 200 or not isinstance(json.load(response), list):
            raise ValueError("Unexpected catalog response.")
    print("Health and catalog checks passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--example", action="store_true", help="Print a sample JSON configuration and exit")
    parser.add_argument("--config", type=Path, help="Path to deployment JSON outside the repository")
    parser.add_argument("--update", action="store_true", help="Replace an existing Express service revision")
    parser.add_argument("--apply", action="store_true", help="Build, push and deploy. AWS charges may apply.")
    args = parser.parse_args()
    if args.example:
        print(json.dumps(EXAMPLE, indent=2))
        return
    cfg = json.loads(args.config.read_text(encoding="utf-8-sig")) if args.config else EXAMPLE
    body = plan(cfg, args.update)
    operation = "update-express-gateway-service" if args.update else "create-express-gateway-service"
    if not args.apply:
        print(json.dumps({"dryRun": True, "operation": operation, "request": body}, indent=2))
        return
    if not args.config or cfg == EXAMPLE:
        parser.error("--apply requires --config with real resource identifiers.")
    deploy(cfg, operation, body)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"Deployment stopped. {error}") from error
