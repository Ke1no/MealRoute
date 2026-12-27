"""Drive a real Chromium checkout against the packaged app and its isolated test DB.

Run after smoke_test.py. Install via pip install playwright and
python -m playwright install --with-deps chromium. No intercepted or mocked APIs.
"""

from pathlib import Path
import re
import secrets
import sys
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Page, expect, sync_playwright


ARTIFACTS = Path(__file__).resolve().parents[1] / "artifacts"
if "--preview" in sys.argv:
    ARTIFACTS /= "vite-preview"


def screenshot(page, name):
    page.screenshot(path=ARTIFACTS / f"{name}.png", animations="disabled", full_page=True)


def exercise(page: Page, base: str):
    email = f"ui-{secrets.token_hex(6)}@example.com"
    password = secrets.token_urlsafe(16)
    by_id = page.get_by_test_id
    submit = by_id("auth-submit")

    def visit(path):
        page.goto(base + path, wait_until="domcontentloaded")

    def login(secret):
        page.get_by_label("Email", exact=True).fill(email)
        page.get_by_label("Password", exact=True).fill(secret)
        submit.click()

    def expect_cart_redirect():
        expect(page).to_have_url(re.compile(r"/login\?"))
        assert parse_qs(urlsplit(page.url).query)["redirect"] == ["/cart"]

    visit("/unrecognized")
    expect(page.get_by_role("heading", name=re.compile("404"))).to_be_visible()
    visit("/cart")
    expect_cart_redirect()
    visit("/signup")
    for label, value in [
        ("First name", "Lee"),
        ("Last name", "Tester"),
        ("Email", email),
        ("Password", password),
        ("Confirm password", password + "!"),
    ]:
        page.get_by_label(label, exact=True).fill(value)
    submit.click()
    expect(by_id("auth-error")).to_contain_text("match")
    page.get_by_label("Confirm password", exact=True).fill(password)
    submit.click()
    expect(page).to_have_url(re.compile(r"/login(\?|$)"))
    login("wrong-password")
    expect(by_id("auth-error")).to_be_visible()
    login(password)
    expect(page).to_have_url(base + "/")
    expect(by_id("account-menu")).to_be_visible()
    page.reload(wait_until="domcontentloaded")
    expect(by_id("account-menu")).to_be_visible()

    card = by_id("restaurant-card").first
    expect(card).to_be_visible()
    discover_search = page.get_by_role("searchbox", name="Search restaurants or dishes")
    discover_search.fill("gyoza")
    expect(by_id("restaurant-card")).to_have_count(1)
    expect(card).to_contain_text("Noodle House")
    discover_search.clear()
    page.get_by_role("button", name="Pizza", exact=True).click()
    expect(page).to_have_url(re.compile(r"[?&]category=Pizza"))
    expect(card).to_contain_text("Golden Crust")
    page.get_by_role("button", name="All", exact=True).click()
    expect(by_id("restaurant-card")).to_have_count(6)
    page.get_by_label("Sort restaurants").select_option("reverse")
    expect(card).to_contain_text("Taqueria Azul")
    page.get_by_label("Sort restaurants").select_option("")
    expect(card).to_contain_text("Campus Kitchen")
    expect(page.locator(".restaurant-card img")).to_have_count(6)
    page.wait_for_function("""() => [...document.querySelectorAll('.restaurant-card img')]
        .every(img => img.complete && img.naturalWidth > 0)""")
    screenshot(page, "discover")
    page.set_viewport_size({"width": 390, "height": 844})
    expect(card).to_be_visible()
    screenshot(page, "discover-mobile")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Mobile layout overflows"
    page.set_viewport_size({"width": 1440, "height": 960})
    first_href = card.get_attribute("href")
    by_id("save-restaurant").first.click()
    by_id("saved-link").click()
    expect(page).to_have_url(base + "/saved")
    page.reload(wait_until="domcontentloaded")
    expect(by_id("restaurant-card")).to_have_count(1)
    expect(card).to_have_attribute("href", first_href)
    card.click()

    add = by_id("add-item").first
    expect(add).to_be_visible()
    search = page.get_by_role("searchbox", name="Search this menu")
    search.fill("unavailable")
    expect(page).to_have_url(re.compile(r"[?&]q=unavailable"))
    page.reload(wait_until="domcontentloaded")
    expect(search).to_have_value("unavailable")
    search.clear()
    expect(add).to_be_visible()
    screenshot(page, "menu")
    add.click()
    expect(by_id("cart-count")).to_have_text("1")
    expect(page.get_by_role("link", name=re.compile("View cart"))).to_be_visible()
    add.click()
    expect(by_id("cart-count")).to_have_text("2")

    by_id("cart-link").click()
    expect(page).to_have_url(base + "/cart")
    page.reload(wait_until="domcontentloaded")
    expect(by_id("cart-count")).to_have_text("2")
    expect(by_id("remove-item")).to_have_count(1)
    expect(by_id("checkout")).to_be_visible()
    expect(page.locator("aside")).to_contain_text(re.compile(r"Total items\s*2"))
    screenshot(page, "cart")
    by_id("remove-item").click()
    expect(page.get_by_role("heading", name="Your cart is empty")).to_be_visible()
    expect(by_id("cart-count")).to_have_text("0")
    visit(first_href)
    add.click()
    expect(by_id("cart-count")).to_have_text("1")
    by_id("cart-link").click()
    by_id("checkout").click()
    expect(page).to_have_url(base + "/checkout")
    expect(by_id("place-order")).to_be_enabled()
    screenshot(page, "checkout")
    by_id("place-order").click()
    expect(page).to_have_url(base + "/order-confirmation")
    expect(page.get_by_role("heading", name="Order confirmed")).to_be_visible()
    expect(by_id("cart-count")).to_have_text("0")
    screenshot(page, "confirmation")
    by_id("account-menu").click()
    by_id("logout").click()
    expect(by_id("account-menu")).not_to_be_visible()
    visit("/cart")
    expect_cart_redirect()
    login(password)
    expect(page).to_have_url(base + "/cart")
    expect(by_id("account-menu")).to_be_visible()
    expect(page.get_by_role("heading", name="Your cart is empty")).to_be_visible()
    expect(by_id("cart-count")).to_have_text("0")
    expect(by_id("remove-item")).to_have_count(0)
    other = page.context.new_page()
    try:
        other.goto(base + "/cart")
        expect(other.get_by_test_id("account-menu")).to_be_visible()
        other.get_by_test_id("account-menu").click()
        other.get_by_test_id("logout").click()
        expect(other.get_by_test_id("login-link")).to_be_visible()
        expect_cart_redirect()
    finally:
        other.close()


def run(base: str):
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        context = browser.new_context(viewport={"width": 1440, "height": 960}, reduced_motion="reduce")
        page = context.new_page()
        page.set_default_timeout(15_000)
        expect.set_options(timeout=15_000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        trace = []

        def record(response):
            if response.request.resource_type in ("fetch", "xhr"):
                url = urlsplit(response.url)
                if url.netloc == urlsplit(base).netloc:
                    trace.append((response.request.method, url.path, response.status))

        page.on("response", record)
        try:
            exercise(page, base.rstrip("/"))
            assert not errors, errors
            for endpoint in ("/signup", "/login", "/cart", "/cart/checkout", "/logout"):
                assert any(
                    method == "POST" and path in (endpoint, "/api" + endpoint) and 200 <= code < 300
                    for method, path, code in trace
                ), f"Expected successful POST {endpoint}"
            assert any(method == "DELETE" and "/cart/" in path and code == 200 for method, path, code in trace)
            assert any(method == "POST" and path.endswith("/login") and code == 401 for method, path, code in trace)
            print("PASS: signup, failed and successful login, session restore, menu search, cart, checkout and logout")
        except Exception:
            screenshot(page, "failure")
            raise
        finally:
            # No request bodies, query strings, cookies, or authentication headers.
            with (ARTIFACTS / "api-trace.tsv").open("w", encoding="utf-8") as log:
                print("method", "path", "status", sep="\t", file=log)
                for row in trace:
                    print(*row, sep="\t", file=log)
            context.close()
            browser.close()


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080")
