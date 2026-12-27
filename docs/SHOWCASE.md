# Browser walkthrough and verification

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

The HTTP test checks isolated customer sessions, validation, rejected requests, concurrent additions, logout and login, deletion and checkout. The browser test uses Chromium against the server with real cookies, direct route navigation, refreshes and a 390-pixel mobile layout. The test captures images under the ignored `artifacts/` directory.

## Read the trace

The browser records the method, URL path and status in `artifacts/api-trace.tsv`. In a successful run, look for a guest cart read returning 401, signup returning 201, the intentionally wrong password returning 401 and a valid login returning 200. Adds, removal and checkout each return 200 and trigger a new cart read. After logout, the next cart read returns 401. [Match requests to controllers](API.md).

The two older images under `docs/assets` show the original browse-only prototype. Use the workflow artifacts for the full ordering interface.
