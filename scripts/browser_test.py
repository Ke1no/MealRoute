"""Drive a real Chromium checkout against the packaged app and its isolated test DB.

Run after smoke_test.py. Install via pip install playwright and
python -m playwright install --with-deps chromium. The archived flow uses real
APIs. Race, disconnect and failure checks are separate from the recording.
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


def backend_handler(method, path, status):
    """Map the observed URL to the MVC handler or the security filter that answered."""
    if status is None:
        return "No response"
    if status == 403:
        return "Spring Security (forbidden)"
    if status == 401 and path != "/api/login":
        return "Spring Security (authenticationEntryPoint)"
    route = re.sub(r"/\d+(?=/|$)", "/{id}", path)
    return {
        ("GET", "/api/csrf"): "HealthController.csrf",
        ("GET", "/api/restaurants/menu"): "MenuController.getMenuForAllRestaurants",
        ("GET", "/api/restaurant/{id}/menu"): "MenuController.getMenuByRestaurant",
        ("POST", "/api/signup"): "CustomerController.signUp",
        ("POST", "/api/login"): "Spring Security (formLogin)",
        ("GET", "/api/cart"): "CartController.getCart",
        ("POST", "/api/cart"): "CartController.addToCart",
        ("DELETE", "/api/cart/{id}"): "CartController.removeFromCart",
        ("POST", "/api/cart/checkout"): "CartController.checkout",
        ("POST", "/api/logout"): "Spring Security (logout)",
    }.get((method, route), "UNMAPPED")


def login(page, email, password):
    page.get_by_label("Email", exact=True).fill(email)
    page.get_by_label("Password", exact=True).fill(password)
    page.get_by_test_id("auth-submit").click()


def exercise(page: Page, base: str):
    email = f"ui-{secrets.token_hex(6)}@example.com"
    password = secrets.token_urlsafe(16)
    by_id = page.get_by_test_id
    submit = by_id("auth-submit")
    discover_search = page.locator("header").get_by_role("searchbox", name="Search restaurants or dishes")
    reset = page.get_by_role("button", name="Clear filters")

    def visit(path):
        page.goto(base + path, wait_until="domcontentloaded")

    def expect_cart_redirect():
        expect(page).to_have_url(re.compile(r"/login\?"))
        expect(page).to_have_title("MealRoute • Sign in")
        assert parse_qs(urlsplit(page.url).query)["redirect"] == ["/cart"]

    visit("/unrecognized")
    expect(page.get_by_role("heading", name=re.compile("404"))).to_be_visible()
    expect(page).to_have_title("MealRoute • Page not found")
    expect(by_id("login-link")).to_be_visible()
    visit("/cart")
    expect_cart_redirect()
    discover_search.fill("Cedar & Sumac")
    page.get_by_role("button", name="Search all restaurants").click()
    expect(by_id("restaurant-card")).to_have_count(1)
    expect(by_id("restaurant-card")).to_contain_text("Cedar & Sumac")
    assert parse_qs(urlsplit(page.url).query) == {"q": ["Cedar & Sumac"]}
    discover_search.fill("no such dish")
    expect(page.get_by_role("heading", name="No restaurants found")).to_be_visible()
    reset.click()
    expect(page).to_have_url(base + "/")
    visit("/signup")
    expect(page).to_have_title("MealRoute • Create an account")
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
    login(page, email, "wrong-password")
    expect(by_id("auth-error")).to_be_visible()
    login(page, email, password)
    expect(page).to_have_url(base + "/")
    expect(by_id("account-menu")).to_be_visible()
    expect(by_id("restaurant-card")).to_have_count(12)
    page.reload(wait_until="domcontentloaded")
    expect(by_id("account-menu")).to_be_visible()

    card = by_id("restaurant-card").first
    expect(card).to_be_visible()
    expect(page).to_have_title("MealRoute • Browse restaurants")
    discover_search.press_sequentially("gyoza")
    expect(discover_search).to_have_value("gyoza")
    expect(page).to_have_title("MealRoute • Search results")
    expect(by_id("restaurant-card")).to_have_count(1)
    expect(card).to_contain_text("Noodle House")
    page.get_by_role("button", name="Asian", exact=True).click()
    page.get_by_label("Sort restaurants").select_option("reverse")
    expect(card).to_contain_text("Noodle House")
    reset.click()
    expect(page).to_have_url(base + "/")
    expect(discover_search).to_have_value("")
    expect(page.get_by_label("Sort restaurants")).to_have_value("")
    expect(by_id("restaurant-card")).to_have_count(12)
    expect(reset).to_have_count(0)
    page.get_by_role("button", name="Pizza", exact=True).click()
    expect(page).to_have_url(re.compile(r"[?&]category=Pizza"))
    expect(card).to_contain_text("Golden Crust")
    for category, restaurant in [
        ("Burgers", "Griddle & Bun"),
        ("Dessert", "Honeycrumb Bakery"),
        ("Chinese", "Red Lantern Sichuan"),
        ("Korean", "Seoul Crunch"),
        ("Indian", "Saffron Table"),
        ("Café", "Pearl & Pour"),
    ]:
        page.get_by_role("button", name=category, exact=True).click()
        expect(by_id("restaurant-card")).to_have_count(1)
        expect(card).to_contain_text(restaurant)
    page.get_by_role("button", name="All", exact=True).click()
    expect(by_id("restaurant-card")).to_have_count(12)
    page.get_by_label("Sort restaurants").select_option("reverse")
    expect(card).to_contain_text("Taqueria Azul")
    reset.click()
    expect(card).to_contain_text("Campus Kitchen")
    expect(page.locator(".restaurant-card img")).to_have_count(12)
    page.wait_for_function("""() => [...document.querySelectorAll('.restaurant-card img')]
        .every(img => img.complete && img.naturalWidth > 0)""")
    screenshot(page, "discover")
    for width in (320, 761, 1041, 1221, 390):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("""() => {
            const box = selector => document.querySelector(selector).getBoundingClientRect()
            const brand = box('.brand'), search = box('header .search'), nav = box('header nav')
            return document.documentElement.scrollWidth <= innerWidth &&
                brand.right <= nav.left && (search.top >= nav.bottom ||
                (brand.right <= search.left && search.right <= nav.left))
        }"""), f"Navigation overlaps at {width}px"
    expect(card).to_be_visible()
    expect(discover_search).to_be_visible()
    discover_search.fill("boba")
    expect(by_id("restaurant-card").first).to_be_visible()
    reset.click()
    expect(by_id("restaurant-card")).to_have_count(12)
    screenshot(page, "discover-mobile")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Mobile layout overflows"
    page.set_viewport_size({"width": 1440, "height": 960})
    first_href = card.get_attribute("href")
    by_id("save-restaurant").first.click()
    by_id("saved-link").click()
    expect(page).to_have_url(base + "/saved")
    expect(page).to_have_title("MealRoute • Saved restaurants")
    page.get_by_role("searchbox", name="Search saved restaurants").fill("campus")
    reset.click()
    expect(page).to_have_url(base + "/saved")
    page.reload(wait_until="domcontentloaded")
    expect(by_id("restaurant-card")).to_have_count(1)
    expect(card).to_have_attribute("href", first_href)
    card.click()

    add = by_id("add-item").first
    expect(add).to_be_visible()
    expect(page).to_have_title("MealRoute • Campus Kitchen")
    search = page.get_by_role("searchbox", name="Search this menu")
    search.press_sequentially("unavailable")
    expect(page).to_have_url(re.compile(r"[?&]q=unavailable"))
    page.reload(wait_until="domcontentloaded")
    expect(search).to_have_value("unavailable")
    expect(discover_search).to_have_value("")
    discover_search.fill("ramen")
    expect(search).to_have_value("unavailable")
    page.locator("header").get_by_role("button", name="Clear search").click()
    expect(search).to_have_value("unavailable")
    search.clear()
    expect(by_id("add-item")).to_have_count(9)
    screenshot(page, "menu")
    add.click()
    expect(by_id("cart-count")).to_have_text("1")
    expect(page.get_by_role("link", name=re.compile("View cart"))).to_be_visible()
    add.click()
    expect(by_id("cart-count")).to_have_text("2")

    by_id("cart-link").click()
    expect(page).to_have_url(base + "/cart")
    expect(page).to_have_title("MealRoute • Your cart")
    page.reload(wait_until="domcontentloaded")
    expect(by_id("cart-count")).to_have_text("2")
    expect(by_id("remove-item")).to_have_count(1)
    expect(by_id("checkout")).to_be_visible()
    expect(page.locator("aside")).to_contain_text(re.compile(r"Total items\s*2"))
    screenshot(page, "cart")
    by_id("remove-item").click()
    expect(page.get_by_role("heading", name="Your cart is empty")).to_be_visible()
    expect(by_id("cart-count")).to_have_text("0")
    discover_search.fill("Mapo tofu")
    discover_search.press("Enter")
    expect(page).to_have_url(base + "/?q=Mapo+tofu")
    expect(by_id("restaurant-card")).to_have_count(1)
    expect(card).to_contain_text("Red Lantern Sichuan")
    card.click()
    expect(page).to_have_title("MealRoute • Red Lantern Sichuan")
    expect(search).to_have_value("Mapo tofu")
    expect(by_id("add-item")).to_have_count(1)
    tofu = page.get_by_role("heading", name=re.compile("Mapo tofu", re.I))
    expect(tofu).to_be_visible()
    add.click()
    expect(by_id("cart-count")).to_have_text("1")
    by_id("cart-link").click()
    expect(tofu).to_be_visible()
    by_id("checkout").click()
    expect(page).to_have_url(base + "/checkout")
    expect(page).to_have_title("MealRoute • Checkout")
    expect(by_id("place-order")).to_be_enabled()
    screenshot(page, "checkout")
    before = page.evaluate("Date.now()")
    by_id("place-order").click()
    expect(page).to_have_url(base + "/order-confirmation")
    expect(page.get_by_role("heading", name="Order confirmed")).to_be_visible()
    expect(page).to_have_title("MealRoute • Order confirmed")
    placed = page.locator("aside time")
    expect(placed).to_be_visible()
    instant = placed.get_attribute("datetime")
    assert before <= placed.evaluate("el => Date.parse(el.dateTime)") <= page.evaluate("Date.now()")
    expect(placed).to_have_text(placed.evaluate("""el => new Intl.DateTimeFormat('en-US',
        {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(el.dateTime))"""))
    page.reload(wait_until="domcontentloaded")
    expect(placed).to_have_attribute("datetime", instant)
    expect(tofu).to_be_visible()
    expect(by_id("cart-count")).to_have_text("0")
    screenshot(page, "confirmation")
    by_id("account-menu").click()
    by_id("logout").click()
    expect(by_id("login-link")).to_be_visible()
    expect(by_id("restaurant-card")).to_have_count(12)
    visit("/cart")
    expect_cart_redirect()
    login(page, email, password)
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
        other.get_by_role("button", name="Switch account").click()
        expect(other).to_have_url(base + "/login")
        expect(other.get_by_test_id("login-link")).to_be_visible()
        expect_cart_redirect()
    finally:
        other.close()
    return email, password


def exercise_cart_recovery(page: Page, base: str):
    """Use two tabs and delay checkout so a real cart change lands before it."""
    by_id = page.get_by_test_id
    page.goto(base + "/restaurants/9?q=Mapo+tofu")
    by_id("add-item").click()
    expect(by_id("cart-count")).to_have_text("1")
    by_id("cart-link").click()
    expect(page).to_have_url(base + "/cart")
    by_id("account-menu").click()
    dialog = page.get_by_role("dialog", name="Your account")
    dialog.get_by_role("link", name="View your cart").click()
    expect(dialog).not_to_be_visible()
    by_id("checkout").click()
    expect(by_id("place-order")).to_be_enabled()

    other = page.context.new_page()
    try:
        other.goto(base + "/restaurants/9?q=Mapo+tofu")
        expect(other.get_by_test_id("cart-count")).to_have_text("1")
        pending = []
        page.route("**/api/cart/checkout", lambda route: pending.append(route), times=1)
        with page.expect_request("**/api/cart/checkout"):
            by_id("place-order").click()
        expect(by_id("place-order")).to_be_disabled()
        other.get_by_test_id("add-item").click()
        expect(other.get_by_test_id("cart-count")).to_have_text("2")
        expect(by_id("cart-count")).to_have_text("2")
        with page.expect_response("**/api/cart/checkout") as checkout:
            pending[0].continue_()
        assert checkout.value.status == 409
        expect(page).to_have_url(base + "/cart")
        expect(page.locator("aside")).to_contain_text("$29.50")
        expect(page.get_by_text("Your cart changed.", exact=False)).to_be_visible()

        by_id("checkout").click()
        expect(by_id("place-order")).to_be_enabled()
        page.context.set_offline(True)
        try:
            by_id("place-order").click()
            expect(page.get_by_role("button", name="Try again")).to_be_visible()
        finally:
            page.context.set_offline(False)
        expect(by_id("place-order")).to_be_enabled()
        expect(by_id("cart-count")).to_have_text("2")
        other.get_by_test_id("cart-link").click()
        other.get_by_test_id("remove-item").click()
        expect(other.get_by_test_id("cart-count")).to_have_text("0")
        expect(by_id("cart-count")).to_have_text("0")
        expect(page.get_by_role("heading", name="Your cart is empty")).to_be_visible()
        expect(by_id("place-order")).to_have_count(0)
    finally:
        other.close()


def exercise_logout_failure(page: Page):
    """Hold the response to exercise all dismissal controls, then fail and retry."""
    account = page.get_by_test_id("account-menu")
    dialog = page.get_by_role("dialog", name="Your account")
    close = dialog.get_by_role("button", name="Close")
    account.click()
    page.context.set_offline(True)
    try:
        dialog.get_by_role("button", name="Log out").click()
        expect(dialog.get_by_role("alert")).to_contain_text("connection")
        expect(close).to_be_enabled()
        page.keyboard.press("Escape")
        expect(dialog).not_to_be_visible()
    finally:
        page.context.set_offline(False)
    expect(page.get_by_role("heading", name="Your cart is empty")).to_be_visible()
    for action in ("Switch account", "Log out"):
        account.click()
        expect(dialog.get_by_role("alert")).to_have_count(0)
        pending = []
        page.route("**/api/logout", lambda route: pending.append(route), times=1)
        with page.expect_request("**/api/logout"):
            dialog.get_by_role("button", name=action).click()
        expect(dialog).to_have_attribute("aria-busy", "true")
        expect(dialog.get_by_role("status")).to_have_text("Signing out…")
        for label in ("Close", "View your cart", "Switch account", "Log out"):
            expect(dialog.get_by_role("button", name=label)).to_be_disabled()
        page.keyboard.press("Escape")
        page.mouse.click(2, 2)
        expect(dialog).to_be_visible()
        assert len(pending) == 1
        pending[0].fulfill(status=503, body="")
        expect(dialog.get_by_role("alert")).to_contain_text("Please try again")
        expect(close).to_be_enabled()
        expect(dialog.get_by_role("button", name=action)).to_be_enabled()
        if action == "Switch account":
            close.click()
            expect(dialog).not_to_be_visible()
    dialog.get_by_role("button", name="Log out").click()
    expect(page.get_by_test_id("login-link")).to_be_visible()
    expect(dialog).not_to_be_visible()


def run(base: str):
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        context = browser.new_context(viewport={"width": 1440, "height": 960}, reduced_motion="reduce")
        page = context.new_page()
        page.set_default_timeout(15_000)
        expect.set_options(timeout=15_000)
        errors = []
        context.on("weberror", lambda event: errors.append(str(event.error)))
        trace = []
        pending = {}

        def sent(request):
            url = urlsplit(request.url)
            if url.netloc == urlsplit(base).netloc and url.path.startswith("/api/"):
                tab = "main" if request.frame.page == page else "second"
                pending[request] = len(trace)
                trace.append((request.method, url.path, None, tab))

        def received(response):
            index = pending.pop(response.request, None)
            if index is not None:
                method, path, _, tab = trace[index]
                trace[index] = (method, path, response.status, tab)

        context.on("request", sent)
        context.on("response", received)
        try:
            email, password = exercise(page, base.rstrip("/"))
            context.remove_listener("request", sent)
            context.remove_listener("response", received)
            assert not errors, errors
            assert not pending, "An API request did not receive a response"
            assert all(backend_handler(m, p, s) != "UNMAPPED" for m, p, s, _ in trace), trace
            assert all(s in (200, 201, 401) for _, _, s, _ in trace), trace
            assert any(p == "/api/logout" and s == 200 and t == "second" for _, p, s, t in trace)
            for endpoint in ("/signup", "/login", "/cart", "/cart/checkout", "/logout"):
                assert any(
                    method == "POST" and path == "/api" + endpoint and 200 <= code < 300
                    for method, path, code, _ in trace
                ), f"Expected successful POST {endpoint}"
            assert any(m == "DELETE" and "/cart/" in p and s == 200 for m, p, s, _ in trace)
            assert any(m == "POST" and p == "/api/login" and s == 401 for m, p, s, _ in trace)
            print(f"PASS: global and menu search, filters, titles, auth, cart, timed receipt, logout ({len(trace)} API responses)")
            login(page, email, password)
            expect(page.get_by_test_id("account-menu")).to_be_visible()
            exercise_cart_recovery(page, base.rstrip("/"))
            print("PASS: tab sync, stale checkout rejection, offline recovery without replay")
            exercise_logout_failure(page)
            assert not errors, errors
            print("PASS: pending logout and switch account, inline errors and recovery")
        except Exception:
            screenshot(page, "failure")
            raise
        finally:
            # No request bodies, query strings, cookies, or authentication headers.
            with (ARTIFACTS / "api-trace.tsv").open("w", encoding="utf-8", newline="\n") as log:
                print("sequence", "tab", "method", "path", "status", "handler", sep="\t", file=log)
                for number, (method, path, code, tab) in enumerate(trace, 1):
                    print(number, tab, method, path, code, backend_handler(method, path, code), sep="\t", file=log)
            context.close()
            browser.close()


if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080")
