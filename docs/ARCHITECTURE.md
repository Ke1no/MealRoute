# Architecture

The Vite dev server strips the `/api` prefix. A packaged build uses the same origin for React assets and API requests. The server accepts both prefixes through two security chains with shared policy. The SPA navigation filter forwards HTML navigation to the app shell while JSON requests retain their original resources.

## Request flow

1. The browser loads the catalog in one request. The service fetches the restaurants and all menu items in two JDBC reads and groups them by restaurant. The detail screen also exercises the single-restaurant menu endpoint.
2. The client checks `GET /cart` to restore a session. A 401 represents a guest. A network error leaves a retry option. Protected routes redirect to sign-in and accept only local return destinations.
3. The client obtains a CSRF token before writes. A successful login rotates the token and the UI verifies the new session with another cart read. Only the server session identifies the customer. A tab change signal invalidates stale cart queries across browser tabs.
4. Each add, removal or checkout obtains a row lock on the authenticated customer's cart. Line and total updates commit together. A repeat add retains the stored unit price for that line. Deleting an item subtracts its full quantity. Reads use a repeatable snapshot.
5. The cart cache is keyed by customer ID. Caffeine coalesces concurrent reads for one key, and the caching advice surrounds the transaction so a write evicts the entry after commit. The catalog and menus have separate caches.
6. The UI takes a cart snapshot before checkout. After success, React Router carries the snapshot into the confirmation screen for that session. The database retains the account and an empty cart. A lost response prompts a cart check rather than silently resubmitting the mutation.

## Runtime boundaries

Local favorites belong to the browser. Account carts live in PostgreSQL. Sessions and Caffeine caches live in a single Java process. A process restart requires a new login and preserves database records. Use one ECS task until session storage and cache invalidation can work across instances.

The schema and seed SQL run automatically by default. Sample inserts run only when the restaurants table is empty. This startup path supports the existing course schema and new databases. It does not migrate unrelated schemas or reset edited data. For a managed database, initialize the schema once with a separate provisioning role and set `INIT_DB=never` on the runtime task.

See [API details](API.md) for the request fields and [deployment](DEPLOYMENT.md) for network and secret configuration.
