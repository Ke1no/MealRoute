# HTTP contract

The browser uses `/api`. During development, Vite removes that prefix. The packaged server accepts requests with or without it. API clients should send `Accept: application/json`. Browser navigation to `/cart` with an HTML accept header loads the React page. The client then requests the protected JSON resource.

| Method | Path | Handler | Success |
| --- | --- | --- | --- |
| GET | `/health` (root only) | HealthController.health | 200 with `{"status":"ok"}` |
| GET | `/csrf` | HealthController.csrf | 200 with `token` and an XSRF-TOKEN cookie |
| GET | `/restaurants/menu` | MenuController.getMenuForAllRestaurants | 200 with restaurants and nested `menu_items` |
| GET | `/restaurant/{id}/menu` | MenuController.getMenuByRestaurant | 200 with the menu, 404 for unknown restaurant |
| POST | `/signup` | CustomerController.signUp | 201 with an empty body |
| POST | `/login` | Spring Security form login | 200 with a session cookie |
| GET | `/cart` | CartController.getCart | 200 with `id`, `total_price` and `order_items` |
| POST | `/cart` | CartController.addToCart | 200 after adding one unit |
| DELETE | `/cart/{menuItemId}` | CartController.removeFromCart | 200 after deleting the whole line |
| POST | `/cart/checkout` | CartController.checkout | 200 after clearing a nonempty, matching cart |
| POST | `/logout` | Spring Security logout | 200 after clearing the session |

## Cookie flow for Postman and scripts

1. Keep the same host and cookie jar throughout. Make a GET request to `/csrf`. Copy its `token` into the `X-XSRF-TOKEN` header on every write. Keep the returned cookie too.
2. POST JSON to `/signup` with `email`, `first_name`, `last_name` and `password`. The server normalizes the email. Names must be nonblank and up to 100 characters. Use at least eight password characters and at most 72 UTF-8 bytes. Registration creates an empty cart. It leaves the user signed out.
3. POST form fields `username` (the email) and `password` as `application/x-www-form-urlencoded` to `/login`. Get a new CSRF token after login and logout. Keep the session cookie private.
4. Find a menu item's `id` in `/restaurants/menu`. POST `{"menu_id":1}` to `/cart`, replacing 1 with that ID. Repeat to increment quantity. Prices and customer IDs come from the server.
5. A cart line contains `order_item_id`, `menu_item_id`, `restaurant_id`, `quantity`, unit `price`, `menu_item_name`, `menu_item_description` and `menu_item_image_url`. Use the menu item ID for deletion.
6. At checkout, the browser sends the displayed total and a quantity for each **order line ID**, for example `{"total_price":29.50,"quantities":{"31":2}}`. The server compares these values with the locked cart. A changed or empty cart returns 409 and leaves the cart intact. Read the cart again and ask the user to review it before resubmitting. For backward compatibility, checkout also accepts an empty request body. In that case it checks only that the cart contains items. Logout accepts an empty body.

Invalid input returns 400, rejected credentials or a missing session return 401, and absent or invalid CSRF tokens return 403. Unknown menu or cart items return 404. An email already in use returns 409.

## Recorded browser requests

The [archived trace](api-trace.tsv) lists requests from the two-tab ordering walkthrough in send order. Match the final column to [HealthController](../backend/src/main/java/com/laioffer/onlineorder/controller/HealthController.java), [MenuController](../backend/src/main/java/com/laioffer/onlineorder/controller/MenuController.java), [CustomerController](../backend/src/main/java/com/laioffer/onlineorder/controller/CustomerController.java) and [CartController](../backend/src/main/java/com/laioffer/onlineorder/controller/CartController.java). The handler names are mapped from method, path and response status.

[AppConfig](../backend/src/main/java/com/laioffer/onlineorder/AppConfig.java) configures Spring Security to handle login and logout. A guest cart request stops at the authentication entry point with 401 before MVC calls `CartController.getCart`. The deliberate wrong-password attempt also returns 401.

See [the HTTP test](../scripts/smoke_test.py) for an executable client and [the browser test](../scripts/browser_test.py) for the trace generator. The [walkthrough](SHOWCASE.md#read-the-trace) describes reproduction and privacy limits.
