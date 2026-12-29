# Browser walkthrough and verification

The current [restaurant list](assets/mealroute-discover.jpg) and [Red Lantern Sichuan menu](assets/mealroute-menu.jpg) show the 12-restaurant catalog and its two search controls. The [archived request trace](api-trace.tsv) comes from a full Chromium run against the Docker build on 2026-12-29 UTC.

Open the latest successful [Verify MealRoute run](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml). The **verification** artifact contains the JUnit report, a desktop and mobile discovery view, a menu, a cart, checkout, an order confirmation and the browser request trace. **mealroute-application** contains the executable Spring Boot JAR. Artifacts are retained for seven days.

## Reproduce locally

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
