"""Exercise a disposable CI Compose project, including an application restart."""
import os
import subprocess
from urllib.request import urlopen

from smoke_test import Client, check_cart, register, wait_until_ready


def run():
    # Never restart an existing development or production app by accident.
    if os.environ.get("COMPOSE_PROJECT_NAME") != "mealroute_ci" or os.environ.get("CI") != "true":
        raise SystemExit("Requires the disposable mealroute_ci project.")

    base = "http://127.0.0.1:8080"
    user = Client(base)
    wait_until_ready(user)
    catalog = user.request("GET", "/api/restaurants/menu")
    assert len(catalog) == len({restaurant["name"] for restaurant in catalog}) == 12
    for restaurant in catalog:
        menu = restaurant["menu_items"]
        assert len(menu) == len({item["name"] for item in menu}) == 9, restaurant["name"]
        assert user.request("GET", f"/api/restaurant/{restaurant['id']}/menu") == menu
    dishes = [dish for restaurant in catalog for dish in restaurant["menu_items"]]
    assert len({dish["id"] for dish in dishes}) == 108
    assert len({dish["image_url"] for dish in dishes}) == 108
    assert all(dish["price"] > 0 and dish["description"].strip() for dish in dishes)
    for path in {row["image_url"] for row in catalog + dishes}:
        assert path.startswith("/images/") and path.endswith(".jpg"), path
        with urlopen(base + path, timeout=10) as response:
            assert response.headers.get_content_type() == "image/jpeg" and response.read(2) == b"\xff\xd8", path
    with urlopen(base + "/", timeout=10) as response:
        assert b'id="root"' in response.read()

    login = register(user)
    item = dishes[0]
    user.request("POST", "/cart", {"menu_id": item["id"]})
    cart_id = check_cart(user, item, 1)

    subprocess.run(["docker", "compose", "restart", "app"], check=True)
    fresh = Client(base)
    wait_until_ready(fresh)
    assert fresh.request("GET", "/restaurants/menu") == catalog
    fresh.request("POST", "/login", login)
    assert check_cart(fresh, item, 1) == cart_id
    fresh.request("POST", "/cart/checkout")
    check_cart(fresh)
    print("PASS: packaged images, catalog stability, account and cart persistence across restart")


if __name__ == "__main__":
    run()
