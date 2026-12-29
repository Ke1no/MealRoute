"""Exercise the actual Pages bundle under a repository path, or test the live URL."""

import argparse
import math
import shutil
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def site(target):
    if target.startswith("https://"):
        yield target.rstrip("/") + "/"
        return
    assert not list((Path(target) / "assets").glob("auth-*.js")), "Unexpected sign-in bundle"
    with TemporaryDirectory() as folder:
        shutil.copytree(target, Path(folder) / "MealRoute")
        handler = partial(QuietHandler, directory=folder)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield f"http://127.0.0.1:{server.server_port}/MealRoute/"
            finally:
                server.shutdown()
                thread.join()


def check(browser, base, capture):
    ctx = browser.new_context(viewport={"width": 1280, "height": 1150}, device_scale_factor=1.5,
                              reduced_motion="reduce", locale="en-US", timezone_id="America/Los_Angeles")
    errors = []

    def inspect(request):
        if request.method != "GET" or not request.url.startswith(base) or "/api/" in request.url:
            errors.append(f"Unexpected request {request.method} {request.url}")

    ctx.on("request", inspect)
    ctx.on("response", lambda res: errors.append(f"{res.status} {res.url}") if res.status >= 400 else None)
    ctx.on("weberror", lambda err: errors.append(str(err.error)))
    page = ctx.new_page()
    by_id = page.get_by_test_id
    cards = by_id("restaurant-card")
    total = page.locator("aside .total strong").last

    def frame(name, through=None):
        page.mouse.move(0, 0)
        page.evaluate("scrollTo(0, 0)")
        page.evaluate("document.fonts.ready")
        if through is not None:
            bottom = through.evaluate("el => el.getBoundingClientRect().bottom")
            page.set_viewport_size({**page.viewport_size, "height": math.ceil(bottom) + 14})
        page.wait_for_function("""() => [...document.querySelectorAll('img')]
            .filter(i => i.getBoundingClientRect().top < innerHeight)
            .every(i => i.complete && i.naturalWidth > 0)""")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
        expect(page.get_by_role("alert")).to_have_count(0)
        if capture:
            path = ROOT / "docs" / "assets" / f"mealroute-{name}.jpg"
            page.screenshot(path=path, quality=90, animations="disabled", caret="hide")
            print(path.name, page.viewport_size)

    page.goto(base)
    expect(cards).to_have_count(12)
    expect(by_id("cart-count")).to_have_text("0")
    expect(by_id("login-link")).to_have_count(0)
    frame("preview", page.locator(".restaurant-card").nth(5))
    page.get_by_role("button", name="How it works").click()
    expect(page.get_by_role("dialog")).to_contain_text("without signing in")
    page.keyboard.press("Escape")
    search = page.locator("header input")
    search.fill("Mapo tofu")
    expect(cards).to_have_count(1)
    page.get_by_role("button", name="Clear filters").click()
    expect(cards).to_have_count(12)
    search.fill("Mapo tofu")
    expect(cards).to_have_count(1)
    cards.click()
    page.wait_for_url("**/#/restaurants/9?q=*")
    page.reload()
    expect(page.locator(".dish")).to_have_count(1)
    page.get_by_role("button", name="Show all 9 items").click()
    expect(page.locator(".dish")).to_have_count(9)
    page.set_viewport_size({"width": 414, "height": 950})
    frame("mobile-menu", page.locator(".dish").first)
    by_id("save-restaurant").click()
    expect(by_id("save-restaurant")).to_have_attribute("aria-pressed", "true")
    for count, name in enumerate(["Mapo tofu", "Dan dan noodles"], 1):
        page.get_by_role("button", name=f"Add {name} to cart", exact=True).click()
        expect(by_id("cart-count")).to_have_text(str(count))
    by_id("cart-link").click()
    expect(total).to_have_text("$28.25")
    page.reload()
    expect(by_id("remove-item")).to_have_count(2)
    expect(total).to_have_text("$28.25")
    frame("mobile-cart")
    by_id("checkout").click()
    by_id("place-order").click()
    expect(page.locator("time")).to_be_visible()
    expect(by_id("cart-count")).to_have_text("0")
    expect(total).to_have_text("$28.25")
    frame("mobile-receipt")
    page.reload()
    expect(total).to_have_text("$28.25")
    by_id("saved-link").click()
    expect(cards).to_have_count(1)
    expect(cards).to_contain_text("Red Lantern Sichuan")
    other = ctx.new_page()
    other.goto(base + "#/restaurants/9?q=tofu")
    for count in (1, 2):
        other.get_by_role("button", name="Add Mapo tofu to cart", exact=True).click()
        expect(by_id("cart-count")).to_have_text(str(count))
    by_id("cart-link").click()
    expect(by_id("remove-item")).to_have_count(1)
    by_id("remove-item").click()
    expect(other.get_by_test_id("cart-count")).to_have_text("0")
    for route in ("login", "signup"):
        page.goto(base + "#/" + route)
        expect(cards).to_have_count(12)
        expect(page.locator("input[type=password]")).to_have_count(0)
    restaurants = cards.evaluate_all("""links => links.map(a => [a.href, a.querySelector('h3').textContent])""")
    for url, name in restaurants:
        page.goto(url)
        expect(page.get_by_role("heading", level=1)).to_have_text(name)
        photos = page.locator(".dish img")
        expect(photos).to_have_count(9)
        photos.evaluate_all("""images => Promise.all(images.map(img => {
            img.loading = 'eager'
            return img.decode()
        }))""")
    ctx.close()
    assert not errors, errors
    print("Pages passed: 12 menus, 108 photos, search, favorites, deep links, mobile checkout, reload, two tabs, static GETs only.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", nargs="?", default=str(ROOT / "frontend" / "dist-demo"))
    parser.add_argument("--capture", action="store_true", help="Refresh the README and walkthrough screenshots")
    args = parser.parse_args()
    with site(args.target) as url, sync_playwright() as playwright:
        chromium = playwright.chromium.launch()
        check(chromium, url, args.capture)
        chromium.close()
