# Architecture

The Vite dev server strips the `/api` prefix. A packaged build uses the same origin for React assets and API requests. The server accepts both prefixes through two security chains with shared policy. The SPA navigation filter forwards HTML navigation to the app shell while JSON requests retain their original resources.

## GitHub Pages demo

The [public demo](https://ke1no.github.io/MealRoute/) shares the React views with the full app. During the demo build, Vite reads the seeded menu from the disposable CI server and bundles only restaurant and dish IDs, names, addresses, descriptions, prices and relative image paths. Hash routes keep links under the repository URL. The build omits the sign-in and registration screens.

The demo uses browser storage for favorites and cart lines. It looks up current prices in the sample menu and totals whole cents. Browsers with Web Locks serialize cart edits across tabs. Checkout compares the displayed cart with the saved lines, clears a matching cart and keeps the receipt in the current history entry. Only the static build directory is published. See the [browser checks](SHOWCASE.md#test-the-public-demo).

## Request flow

1. The browser loads the catalog in one request. The service fetches the restaurants and all menu items in two JDBC reads and groups them by restaurant. The detail screen also exercises the single-restaurant menu endpoint.
2. The client checks `GET /cart` to restore a session. A 401 represents a guest. A network error leaves a retry option. Protected routes redirect to sign-in and accept only local return destinations.
3. The client obtains a CSRF token before writes. A successful login rotates the token and the UI verifies the new session with another cart read. Only the server session identifies the customer. A tab change signal invalidates stale cart queries across browser tabs.
4. Each add, removal or checkout obtains a row lock on the authenticated customer's cart. Line and total updates commit together. A repeat add retains the stored unit price for that line. Deleting an item subtracts its full quantity. Reads use a repeatable snapshot. After a successful write, a BroadcastChannel message tells other tabs in the session to refresh. Each tab reads its own cart from the server.
5. The cart cache is keyed by customer ID. Caffeine coalesces concurrent reads for one key, and the caching advice surrounds the transaction so a write evicts the entry after commit. The catalog and menus have separate caches.
6. The UI takes a cart snapshot before checkout. Under the row lock, the server compares the submitted line IDs, quantities and total against PostgreSQL. If another client changed or emptied the cart, checkout returns 409 for review. After success, the browser records the confirmation time once as an ISO timestamp. React Router carries both values in the current history entry. Refreshing the receipt preserves the original local date and time. A different session cannot display the old snapshot. The database retains the account and an empty cart. A lost response prompts a cart check to avoid a duplicate submission.
7. During logout or account switching the account dialog blocks dismissal by Escape, backdrop and close button. The client verifies the session with a cart read. A failed sign-out with an active session keeps the dialog open with a retryable error.
8. The client attempts requests immediately, even when the browser reports an offline network. The local server may still be reachable. If a connection fails, the UI releases pending controls. Reconnecting can refresh reads. Writes require an explicit user action and are never queued for reconnect.

## Runtime boundaries

Local favorites belong to the browser. Account carts live in PostgreSQL. Sessions and Caffeine caches live in a single Java process. A process restart requires a new login and preserves database records. Use one ECS task until session storage and cache invalidation can work across instances.

The schema and seed SQL run automatically by default. An empty catalog gets 12 restaurants with nine items each. If all six original demo restaurants are present and the catalog contains only recognized demo entries without duplicates, the seed adds missing restaurants and dishes. Existing IDs, prices, descriptions and cart references stay intact. Unrecognized catalogs are left alone. For a managed database, initialize the schema once with a separate provisioning role and set `INIT_DB=never` on the runtime task.

See [API details](API.md) for the request fields and [deployment](DEPLOYMENT.md) for network and secret configuration.
