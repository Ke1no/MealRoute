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
| POST | `/cart/checkout` | CartController.checkout | 200 after clearing the cart |
| POST | `/logout` | Spring Security logout | 200 after clearing the session |

## Cookie flow for Postman and scripts

1. Keep the same host and cookie jar throughout. Make a GET request to `/csrf`. Copy its `token` into the `X-XSRF-TOKEN` header on every write. Keep the returned cookie too.
2. POST JSON to `/signup` with `email`, `first_name`, `last_name` and `password`. The server normalizes the email. Names must be nonblank and up to 100 characters. Use at least eight password characters and at most 72 UTF-8 bytes. Registration creates an empty cart. It leaves the user signed out.
3. POST form fields `username` (the email) and `password` as `application/x-www-form-urlencoded` to `/login`. Get a new CSRF token after login and logout. Keep the session cookie private.
4. Find a menu item's `id` in `/restaurants/menu`. POST `{"menu_id":1}` to `/cart`, replacing 1 with that ID. Repeat to increment quantity. Prices and customer IDs come from the server.
5. A cart line contains `order_item_id`, `menu_item_id`, `restaurant_id`, `quantity`, unit `price`, `menu_item_name`, `menu_item_description` and `menu_item_image_url`. Use the menu item ID for deletion. Checkout and logout accept an empty body.

Invalid input returns 400, rejected credentials or a missing session return 401, and absent or invalid CSRF tokens return 403. Unknown menu or cart items return 404. An email already in use returns 409.

See [the HTTP test](../scripts/smoke_test.py) for an executable client and [the browser test](../scripts/browser_test.py) for the exact method, path and status trace written to `artifacts/api-trace.tsv`. Neither records passwords or cookie values.
