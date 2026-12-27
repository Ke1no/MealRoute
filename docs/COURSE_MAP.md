# QuickBite implementation checklist

MealRoute keeps the course package name, Spring MVC routes, PostgreSQL tables and snake_case JSON. The UI uses original branding, a fictional Berkeley catalog and local images. Lesson numbers differ between the lecture notes and coding pad.

| Lessons | Implemented work | Where to verify |
| --- | --- | --- |
| 2–10 | Java 21, Gradle, Spring Boot 4, SQL constraints and Spring Data JDBC | `backend/db`, `entity`, `repository` |
| 11–14 | DTOs, services, registration, password encoding, session login, logout and per-user carts | `AppConfig`, `controller`, `service`, [API](API.md) |
| 15–20 | React state, TypeScript, hooks, context, Caffeine caching, Mockito service tests | `frontend/src/lib`, `backend/src/test` |
| 21 | Responsive restaurant and menu pages, search, category filters, ascending and descending sort, saved restaurants, help dialog and missing-page state | `frontend/src/pages`, `frontend/src/components` |
| 22 | Fetch client, Vite proxy, TanStack Query, session restore, protected routes, cart counts, checkout and confirmation | `frontend/src/App.tsx`, `frontend/src/lib`, `scripts/browser_test.py` |
| 22 exercises | URL-backed menu search, total quantity, request trace and removal of a cart line | `restaurant.tsx`, `cart.tsx`, [API](API.md) |
| 23–27 | Combined frontend and API image, PostgreSQL configuration, RDS, ECR and ECS Express deployment instructions | `Dockerfile`, `compose.yaml`, [AWS guide](DEPLOYMENT.md) |

## Try the acceptance checks

- Search for **gyoza** to find Noodle House by dish. Clear the search, select **Pizza**, then choose **All** and sort by **Name Z–A**. Save one restaurant and reload Saved.
- In a signed-out window, open `/cart` directly. The login URL carries `redirect=%2Fcart`. Create an account, try a mismatched confirmation, then sign in and reload.
- Search within a restaurant and reload. The query stays in the URL. Add the same dish twice. Check that the header and totals show two units and the cart has one line.
- Remove that line, add another dish and check out. A successful response clears the cart and the UI shows the previous total. Sign out and verify that opening the cart requires login again.

## Implementation notes

- The released catalog can be browsed anonymously. Cart data requires a server session.
- Native dialogs and accessible form controls implement the interactions demonstrated with component libraries in class.
- PostgreSQL initializes without dropping tables. Existing catalogs stay intact. The course sample account and SQL reset script are omitted.
- CSRF protection remains on. See [the token exchange](API.md) before using a standalone REST client.
- The deployment guide follows the later ECS Express lesson. The repository contains no cloud credentials and deploying infrastructure is a separate operation.
