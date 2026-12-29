# Browser walkthrough and verification

Open the [live demo](https://ke1no.github.io/MealRoute/) and search for **Mapo tofu**. Select Red Lantern Sichuan, choose **Show all 9 items** and add Mapo tofu and Dan dan noodles. Your cart should total **$28.25**. Choose **Checkout → Place order** to see a dated receipt and clear the cart. No account or payment is required.

<p>
  <img src="assets/mealroute-mobile-menu.jpg" width="32%" alt="Red Lantern Sichuan menu with Mapo tofu for $14.75">
  <img src="assets/mealroute-mobile-cart.jpg" width="32%" alt="Cart with two dishes and a $28.25 total">
  <img src="assets/mealroute-mobile-receipt.jpg" width="32%" alt="Order confirmation with a dated receipt and an empty cart">
</p>

## Test the public demo

The Pages build reads the sample menu once from a running, seeded MealRoute instance. The published site uses relative image paths and hash routes so refreshing a restaurant link works under `/MealRoute/`. Cart lines and saved restaurant IDs stay in browser storage. The demo makes no API requests.

With the sample server running on port 8080, Node 24 and Playwright installed, run these commands from the repository root. Set `API_PROXY_TARGET` if the sample server uses another port.

```sh
npm ci --prefix frontend
npm run build:demo --prefix frontend
python scripts/pages_test.py
```

The test serves `frontend/dist-demo` under a temporary repository path. Add `--capture` to refresh the four screenshots in the README and this walkthrough. Run `python scripts/pages_test.py https://ke1no.github.io/MealRoute/` to check the deployed version.

## Verify the full application

The Docker [restaurant list](assets/mealroute-discover.jpg) and [Red Lantern Sichuan menu](assets/mealroute-menu.jpg) show both search controls. The [archived request trace](api-trace.tsv) comes from a full Chromium run against the Docker build on 2026-12-29 UTC.

Open the latest successful [Verify MealRoute run](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml). The **verification** artifact contains the JUnit report, a desktop and mobile discovery view, a menu, a cart, checkout, an order confirmation and the browser request trace. **mealroute-application** contains the executable Spring Boot JAR. Artifacts are retained for seven days.

### Reproduce locally

Start a fresh test database and the packaged site as described in the [README](../README.md). Use a disposable database because the tests create users and perform real writes. They never need a personal account.

With Python 3.10 or later, run the following from the repository root. Use your platform's Python command.

```sh
python -m pip install playwright
python -m playwright install chromium
python scripts/smoke_test.py http://127.0.0.1:8080
python scripts/browser_test.py http://127.0.0.1:8080
```

The HTTP test checks isolated customer sessions, validation, rejected requests, concurrent additions, logout and login, deletion and checkout. The browser test uses real cookies and checks cross-page search, typing, one-click reset, route titles, receipt time after a reload and cross-tab logout. It tests navigation at five additional viewport widths including 320 and 390 pixels. Screenshots go to the ignored `artifacts/` directory.

## Read the trace

The browser test records every same-origin `/api/` request across both tabs in `artifacts/api-trace.tsv`. The sequence is the order sent. The file only includes sequence, tab, method, URL path, status and [handler mapping](API.md#recorded-browser-requests). Query strings, bodies, headers, tokens and cookies are excluded. Parallel reads and session rechecks can vary across runs.

| Archived rows | What to check |
| --- | --- |
| 1–10 | Guest checks, catalog, CSRF, signup (201), deliberately incorrect password (401), successful sign-in and verified cart (200) |
| 11–19 | Restored session, saved restaurants and the Campus Kitchen menu after reload |
| 20–27 | Two additions of the same dish, cart refreshes and deletion of the whole line |
| 28–34 | Search from the cart, open Red Lantern Sichuan, add Mapo tofu, check out, then reload the confirmation |
| 35–41 | Sign out, verify guest access, return to the protected cart and sign in again |
| 42–46 | Use Switch account in the second tab and observe guest cart responses in both tabs |

After recording stops, the test delays a checkout request while another tab adds a dish. The server must return 409, preserve both items and let the user review the updated total. The test disconnects the browser during checkout and logout. It checks that reconnection never submits an order and that a failed logout unlocks the dialog. It also holds the logout request and returns a simulated 503 for each account action to check Escape, the backdrop, the close button, inline errors and retry. These failure scenarios are outside the archive.
