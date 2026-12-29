"""HTTP contract tests for an isolated MealRoute app with a seeded test database.

Start the server first. This creates two unique customers and exercises real cart
writes. Never point it at production. Python 3.10+, no third-party packages.
"""

from concurrent.futures import ThreadPoolExecutor
from copy import copy
from decimal import Decimal
from http.cookiejar import CookieJar
import json
import secrets
import sys
from threading import Barrier
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPCookieProcessor, HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    # A successful-looking HTML login redirect must not pass an API assertion.
    def redirect_request(self, *args, **kwargs):
        return None


class Client:
    def __init__(self, base):
        self.base = base.rstrip("/")
        self.cookies = CookieJar()
        self.opener = build_opener(HTTPCookieProcessor(self.cookies), NoRedirect())
        self.token = None

    def request(self, method, path, payload=None, *, status=200, csrf=True):
        headers = {"Accept": "application/json"}
        body = None
        if method != "GET":
            if csrf and not self.token:
                self.token = self.request("GET", "/csrf")["token"]
            if csrf:
                headers["X-XSRF-TOKEN"] = self.token
            if path == "/login":
                headers["Content-Type"] = "application/x-www-form-urlencoded"
                body = urlencode(payload).encode()
            elif payload is not None:
                headers["Content-Type"] = "application/json"
                body = json.dumps(payload).encode()
        req = Request(self.base + path, data=body, method=method, headers=headers)
        try:
            response = self.opener.open(req, timeout=10)
        except HTTPError as error:
            response = error
        with response:
            allowed = status if isinstance(status, tuple) else (status,)
            if response.status not in allowed:
                raise AssertionError(f"{method} {path} returned {response.status}, expected {status}")
            if path in ("/login", "/logout"):
                self.token = None
            if method == "GET" and status == 200:
                return json.load(response, parse_float=Decimal)
            return response.status

    def duplicate_session(self):
        # Each worker owns a cookie jar but represents the same browser session.
        client = Client(self.base)
        client.token = self.token
        for cookie in self.cookies:
            client.cookies.set_cookie(copy(cookie))
        return client


def wait_until_ready(client):
    deadline = time.monotonic() + 60
    while True:
        try:
            health = client.request("GET", "/health")
            assert health["status"] == "ok", health
            return
        except (URLError, ConnectionError, TimeoutError):
            if time.monotonic() >= deadline:
                raise RuntimeError("MealRoute did not become ready within 60 seconds")
            time.sleep(0.5)


def register(client):
    email = f"smoke-{secrets.token_hex(6)}@example.com"
    password = secrets.token_urlsafe(18)
    user = {"first_name": "Test", "last_name": "Customer", "email": email, "password": password}
    client.request("POST", "/signup", {**user, "password": "short"}, status=400)
    client.request("POST", "/signup", user, status=201)
    client.request("POST", "/signup", {**user, "email": email.upper()}, status=409)
    client.request("GET", "/cart", status=401)
    login = {"username": email, "password": password}
    client.request("POST", "/login", {**login, "password": "incorrect"}, status=401)
    client.request("POST", "/login", login)
    return login


def check_cart(client, menu_item=None, quantity=0):
    cart = client.request("GET", "/cart")
    if menu_item is None:
        assert cart["total_price"] == 0 and cart["order_items"] == [], cart
    else:
        line, = cart["order_items"]
        assert line["menu_item_id"] == menu_item["id"] and line["menu_item_name"] == menu_item["name"], line
        assert line["price"] == menu_item["price"] and line["quantity"] == quantity, line
        assert cart["total_price"] == quantity * menu_item["price"], cart
    return cart["id"]


def add_concurrently(client, payload):
    workers = 5
    ready = Barrier(workers, timeout=10)

    def add(worker):
        ready.wait()
        worker.request("POST", "/cart", payload)

    sessions = [client.duplicate_session() for _ in range(workers)]
    with ThreadPoolExecutor(max_workers=workers) as pool:
        list(pool.map(add, sessions))
    return workers


def checkout_snapshot(client):
    cart = client.request("GET", "/cart")
    return {
        "total_price": float(cart["total_price"]),
        "quantities": {line["order_item_id"]: line["quantity"] for line in cart["order_items"]},
    }


def race_checkout(client):
    expected = checkout_snapshot(client)
    ready = Barrier(2, timeout=10)

    def checkout(worker):
        ready.wait()
        return worker.request("POST", "/cart/checkout", expected, status=(200, 409))

    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = pool.map(checkout, [client.duplicate_session(), client.duplicate_session()])
        assert sorted(statuses) == [200, 409], "Only one checkout may succeed"


def run(base):
    first = Client(base)
    wait_until_ready(first)
    catalog = first.request("GET", "/restaurants/menu")
    restaurant = next(r for r in catalog if r["menu_items"])
    menu = first.request("GET", f"/restaurant/{restaurant['id']}/menu")
    assert menu == restaurant["menu_items"] and "image_url" in restaurant
    first.request("GET", "/restaurant/2147483647/menu", status=404)
    item = menu[0]
    payload = {"menu_id": item["id"]}

    first.request("GET", "/cart", status=401)
    first.request("POST", "/cart", payload, status=401)
    first.request("POST", "/cart/checkout", status=401)
    credentials = register(first)
    first_id = check_cart(first)
    first.request("POST", "/cart", payload, status=403, csrf=False)
    first.request("POST", "/cart", {}, status=400)
    first.request("POST", "/cart", {"menu_id": 2147483647}, status=404)
    check_cart(first)

    quantity = add_concurrently(first, payload)
    check_cart(first, item, quantity)
    second = Client(base)
    register(second)
    assert check_cart(second) != first_id
    second.request("POST", "/cart", payload)
    check_cart(second, item, 1)

    first.request("POST", "/logout")
    first.request("GET", "/cart", status=401)
    first.request("POST", "/login", credentials)
    assert check_cart(first, item, quantity) == first_id
    first.request("DELETE", f"/cart/{item['id']}")
    first.request("DELETE", f"/cart/{item['id']}", status=404)
    check_cart(first)
    first.request("POST", "/cart", payload)
    stale = checkout_snapshot(first)
    first.request("POST", "/cart", payload)
    first.request("POST", "/cart/checkout", stale, status=409)
    first.request("POST", "/cart/checkout", {}, status=400)
    check_cart(first, item, 2)
    race_checkout(first)
    first.request("POST", "/cart/checkout", status=409)
    check_cart(first)
    check_cart(second, item, 1)
    second.request("POST", "/cart/checkout")
    check_cart(second)
    print("PASS: menus, validation, CSRF, sessions, concurrent cart writes, isolation, stale and simultaneous checkout")


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080")
