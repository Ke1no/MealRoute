# MealRoute

[![Verify MealRoute](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml)

MealRoute is a food ordering app built with **React, TypeScript and Spring Boot**. Explore 108 dishes from 12 fictional Berkeley restaurants. Search for Mapo tofu to open Red Lantern Sichuan’s menu, save the restaurant and try checkout.

**Current release** includes an interactive GitHub Pages demo that keeps favorites and your cart in your browser. No sign-in is required. The full app runs locally with Docker and uses PostgreSQL for accounts and carts. Both versions simulate checkout without taking payment.

[Live demo](https://ke1no.github.io/MealRoute/) · [中文启动指南](docs/START_HERE_CN.md) · [Mobile walkthrough](docs/SHOWCASE.md) · [API](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [Course map](docs/COURSE_MAP.md) · [AWS setup](docs/DEPLOYMENT.md)

[![MealRoute home page with search, cuisine filters and two rows of Berkeley restaurants](docs/assets/mealroute-preview.jpg)](https://ke1no.github.io/MealRoute/)

## Run locally

Use Docker Desktop with Linux containers and Compose v2. In PowerShell, run this from the project root.

```powershell
.\scripts\start.ps1
```

The launcher generates a random database password in a new ignored `.env` file, preserves an existing file, builds the UI and API, waits for the health check, and opens the site. If your shell restricts scripts, use the manual setup below.

<details>
<summary>Manual setup on any platform</summary>

Copy `.env.example` to `.env` and enter a unique local `POSTGRES_PASSWORD`. Keep the same password for the lifetime of the database volume.

```sh
docker compose up --build -d
docker compose logs -f app
```

Open [MealRoute](http://127.0.0.1:8080/) after startup. By default, Compose binds the app and PostgreSQL to localhost on ports 8080 and 5432. Set `APP_PORT` or `DATABASE_PORT` in `.env` if a host port is occupied.

</details>

Search from any page using the header. Press Enter to search the whole catalog. On the home page, results update as you type. **Clear filters** resets the search, cuisine and sort order together. Each restaurant also has a separate search for its own menu.

Choose **Sign in → Create an account**, register with a test email and a unique demo password, then sign in. Add a dish twice to see the line quantity change. **Place order** clears the cart and shows a receipt with the local date and time. Payments, delivery and a permanent order ledger are outside this demo.

Run `docker compose down` to stop the demo and keep its data. Avoid the volume deletion flag if you want to keep accounts and carts.

## How it works

- React, TypeScript and React Router handle discovery, saved restaurants, menu search, login redirects and checkout. TanStack Query manages server state.
- Spring Security checks a session cookie on protected routes. Registration creates the account, its authority and its cart in one transaction.
- Spring Data JDBC reads PostgreSQL. Cart writers lock one customer's cart before updating line quantities and the total. Java uses `BigDecimal` for prices.
- Caffeine caches menus and customer carts for up to 60 seconds. Successful cart mutations evict that customer's entry.
- The Docker image serves the compiled UI and JSON API from the same origin. All sample food photos are local, AI-generated illustrations of the menu.

## Develop with hot reload

Install JDK 21 and Node 24 with npm. Set up the root `.env` as described above. Start only the database if the full Compose app is stopped.

```sh
docker compose up -d --wait postgres
cd backend
./gradlew bootRun
```

Use `.\gradlew.bat` on Windows. From the repository root in another terminal, run the following.

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Its `/api` proxy targets `http://127.0.0.1:8080` by default. Use `API_PROXY_TARGET` for a different backend. Vite preview uses the same proxy.

## Verify and package

```sh
cd frontend
npm ci
npm run build
cd ../backend
./gradlew test bootJar
java -jar build/libs/mealroute.jar
```

The [verification workflow](.github/workflows/verify.yml) runs against disposable PostgreSQL and tests both versions in Chromium. It publishes the executable JAR, test reports, screenshots and an [API trace](docs/api-trace.tsv). On `main`, the Pages demo goes live after both the browser and Docker checks pass. [View runs](https://github.com/Ke1no/MealRoute/actions/workflows/verify.yml).

For local HTTP and browser checks, follow [the test instructions](docs/SHOWCASE.md). The [course map](docs/COURSE_MAP.md) tracks the QuickBite milestones and exercises. [Further work](docs/NEXT_STEPS.md) describes the boundaries of this implementation.
