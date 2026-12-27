# Deploy MealRoute on ECS Express Mode

The root Dockerfile packages the React UI and Spring Boot API together. The helper targets one commercial AWS account and region with an existing RDS PostgreSQL instance, ECR repository, ECS cluster, VPC and two IAM roles. **Deployment is opt-in and incurs AWS charges.** Run commands from the repository root with Python 3.10+.

## Preview offline

```powershell
python scripts/deploy_aws.py
python scripts/deploy_aws.py --example | Set-Content -Encoding utf8 "$HOME/mealroute-aws.json"
```

The first command prints an example ECS request. The second writes a sample configuration outside the repository. Replace every example identifier. Keep account IDs as strings. A new image tag is generated on each invocation. Previewing runs no AWS or Docker commands.

## Prepare AWS

Install Docker with Linux containers and a current AWS CLI v2 that supports `aws ecs create-express-gateway-service`. Choose the appropriate AWS profile and sign in. Verify the account and region before creating resources. These examples use `us-west-2` and a DB instance identifier of `mealroute`.

```powershell
$region = 'us-west-2'
aws sts get-caller-identity
aws rds describe-db-instances --region $region --db-instance-identifier mealroute --query 'DBInstances[0].{Host:Endpoint.Address,Port:Endpoint.Port,Engine:Engine,Public:PubliclyAccessible,VPC:DBSubnetGroup.VpcId,Status:DBInstanceStatus}'
aws ecr describe-repositories --region $region --repository-names mealroute
```

- Use an available private PostgreSQL instance with `Public=false`, port 5432 and database `onlineorder`. Copy only the RDS endpoint hostname into `db_host`. Keep the database in private subnets. Allow TCP 5432 in the database security group from the task security group. Restrict administrative access to a trusted path in the VPC.
- Set `subnets` to at least two subnets in distinct availability zones in the same VPC. For a public HTTPS demo choose public subnets with an internet gateway. Private subnets produce an internal endpoint and need outbound access to ECR, S3, CloudWatch Logs and Secrets Manager via endpoints or NAT. Set `task_group` to the task security group ID. ECS manages load balancer ingress. Keep port 8080 closed to the public internet. See [Express Mode networking](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-work.html).
- If the private ECR repository is missing, create it once with `aws ecr create-repository --region $region --repository-name mealroute --image-tag-mutability IMMUTABLE`. Set `repository` to its name and `cluster` to the existing ECS cluster's short name.
- Follow [AWS role setup](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-getting-started.html). The execution role trusts `ecs-tasks.amazonaws.com` and needs `AmazonECSTaskExecutionRolePolicy` plus `secretsmanager:GetSecretValue` on the database secret and `kms:Decrypt` for a customer-managed encryption key. The infrastructure role trusts `ecs.amazonaws.com` and uses `AmazonECSInfrastructureRoleforExpressGatewayServices`. The deploying principal needs access to describe RDS, authenticate and push to ECR, manage and describe this ECS service, and pass both roles.

## Initialize the private database once

From a trusted machine in the VPC, open `psql` as the schema owner with role creation privileges, using the repository root as the working directory. Connect to the existing dedicated `onlineorder` database over TLS. Inspect and back up existing data before applying schema changes. For a fresh install, run the following in `psql`. Skip the seed step for an existing catalog.

```sql
\set ON_ERROR_STOP on
\conninfo
\i backend/db/schema.sql
\i backend/db/seed.sql
CREATE ROLE mealroute_app LOGIN;
\password mealroute_app
GRANT CONNECT ON DATABASE onlineorder TO mealroute_app;
GRANT USAGE ON SCHEMA public TO mealroute_app;
GRANT SELECT ON public.restaurants, public.menu_items TO mealroute_app;
GRANT SELECT, INSERT ON public.authorities TO mealroute_app;
GRANT SELECT, INSERT, UPDATE ON public.customers, public.carts TO mealroute_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_items TO mealroute_app;
GRANT USAGE ON SEQUENCE public.customers_id_seq, public.carts_id_seq, public.order_items_id_seq TO mealroute_app;
```

Use the role name for `db_user`. Store its password in Secrets Manager through the AWS console. For a secret containing only the password, use its complete ARN in `password_secret_arn`. For a JSON object containing a `password` field, append `:password::` to that ARN. Keep the password out of files, shell arguments and images. [ECS injects the secret at task startup](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html). Deploy a fresh revision after rotation.

The helper sets `INIT_DB=never` so the runtime user needs no DDL privileges. `DB_SSLMODE=require` encrypts database traffic. For certificate and hostname verification, provision the RDS CA bundle and configure pgJDBC with `verify-full` before production use.

## Deploy and verify

```powershell
$config = "$HOME/mealroute-aws.json"
python scripts/deploy_aws.py --config $config
# Run only after reviewing the request and estimated charges.
python scripts/deploy_aws.py --config $config --apply
```

Apply checks the account, RDS endpoint and ECR repository. It builds the root Dockerfile for `linux/amd64`, pipes the [ECR login token](https://docs.aws.amazon.com/AmazonECR/latest/userguide/docker-push-ecr-image.html) to Docker via standard input, pushes the tagged image and [creates the Express service](https://docs.aws.amazon.com/cli/latest/reference/ecs/create-express-gateway-service.html) on port 8080. For subsequent releases add `--update` to both commands. Check the target service ARN before applying an update.

The script waits for service stability, checks the deployed image, then requests HTTPS `/health` and `/api/restaurants/menu`. For an internal endpoint run verification from the VPC. A timeout or failed check leaves resources in place. Inspect the printed service ARN, ECS events and CloudWatch logs before retrying.

```powershell
$arn = 'replace-with-the-service-arn'
aws ecs describe-express-gateway-service --region $region --service-arn $arn --query 'service.activeConfigurations[].{Image:primaryContainer.image,Access:ingressPaths}'
```

Open the returned HTTPS URL. Check signup, login, refresh, add, checkout and logout. Session cookies require HTTPS. The service runs one steady-state task because sessions and the cart cache are local. Users may need to sign in again during deployments or restarts. Move sessions and cache invalidation to shared infrastructure before scaling out.

## Cleanup

After confirming the target ARN and backing up any data you need, remove a disposable demo with `aws ecs delete-express-gateway-service --region $region --service-arn $arn`. Monitor [service deletion](https://docs.aws.amazon.com/cli/latest/reference/ecs/delete-express-gateway-service.html) to completion. Review ECR images, logs, RDS instances and snapshots, Secrets Manager, NAT gateways and other billable resources separately. Retain shared infrastructure and remove only dedicated resources you no longer need.
