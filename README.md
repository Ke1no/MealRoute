# MealRoute

[![Verify MealRoute](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml)

MealRoute is a food ordering app built with **React, TypeScript, Spring Boot and PostgreSQL**. Search 108 dishes across 12 fictional Berkeley restaurants, save favorites and check out with a dated receipt.

Try [Mapo tofu at Red Lantern Sichuan](https://ke1no.github.io/MealRoute/#/restaurants/9?q=Mapo+tofu) or browse the full menu. The public demo keeps your cart in the browser. The full app saves carts by account. Both simulate checkout without charging you.

[Live demo](https://ke1no.github.io/MealRoute/) · [Mobile walkthrough](docs/SHOWCASE.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md)

[![MealRoute home page with search, cuisine filters and two rows of Berkeley restaurants](docs/assets/mealroute-preview.jpg)](https://ke1no.github.io/MealRoute/)

## How it works

- **Search across menus.** The full app loads all restaurants and dishes in one request. The browser filters results as you type and carries the search term into the selected menu.
- **Keep carts consistent.** Spring Boot locks the customer's cart during writes. Checkout compares the displayed quantities and total with PostgreSQL and returns HTTP 409 if another tab changed the order.
- **Test the full order flow.** Chromium tests cover simultaneous edits, failed requests and session changes in two tabs. The [request trace](docs/api-trace.tsv) maps browser calls to backend handlers.

<details>
<summary>Run locally with Docker</summary>

With Docker Desktop running Linux containers, run the PowerShell launcher from the project root.

```powershell
.\scripts\start.ps1
```

The launcher creates a random database password in an ignored `.env` file on first use, builds the app and opens [MealRoute](http://127.0.0.1:8080/) after the health check passes.

For manual setup, copy `.env.example` to `.env`, set a unique `POSTGRES_PASSWORD` and run `docker compose up --build -d`. Keep that password for the lifetime of the volume. Change `APP_PORT` or `DATABASE_PORT` if the default ports 8080 and 5432 are occupied.

Choose **Sign in → Create an account** to try account-backed carts. Use `docker compose down` to stop the services and keep the data.

</details>

<details>
<summary>Development, testing and deployment</summary>

Use JDK 21, Node.js 24 and the root `.env` described above. With the full app stopped, start PostgreSQL and the API.

```sh
docker compose up -d --wait postgres
cd backend
./gradlew bootRun
```

Use `.\gradlew.bat` on Windows. In a second terminal at the repository root, run the client.

```sh
cd frontend
npm ci
npm run dev
```

Vite forwards `/api` to `http://127.0.0.1:8080` by default. To package the application, run `npm run build` in `frontend`, then `./gradlew test bootJar` in `backend`.

[GitHub Actions](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml) tests both builds against disposable data and publishes the Pages demo on successful pushes to `main`. See the [browser tests](docs/SHOWCASE.md) and [AWS deployment configuration](docs/DEPLOYMENT.md).

</details>
