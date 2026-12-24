<div align="center">

# ⚖️ BidLedger

### British Auction RFQ & Reverse Procurement Platform

A role-based procurement application where buyers publish Requests for Quotation (RFQs) and suppliers compete through time-bound reverse auctions with configurable extension rules, supplier rankings, and an auditable bid history.

<p>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=white" alt="React 18.3.1"></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-6.x-646CFF?logo=vite&logoColor=white" alt="Vite 6"></a>
  <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white" alt="FastAPI"></a>
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white" alt="Python 3.11 or later"></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-Supported-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
  <a href="https://www.sqlalchemy.org/"><img src="https://img.shields.io/badge/SQLAlchemy-2.x-D71F00?logo=sqlalchemy&logoColor=white" alt="SQLAlchemy 2"></a>
  <a href="https://pytest.org/"><img src="https://img.shields.io/badge/Tests-Pytest-0A9EDC?logo=pytest&logoColor=white" alt="Pytest"></a>
</p>

<p>
  <a href="docs/HLD.md">High-Level Design</a> ·
  <a href="docs/DATABASE_SCHEMA.md">Database Schema</a> ·
  <a href="http://localhost:8000/docs">Local API Docs</a>
</p>

</div>

---

## 📌 About the Project

**BidLedger** is a full-stack Request for Quotation (RFQ) platform built around a **British Auction (reverse auction)** workflow. A buyer creates an RFQ, defines when suppliers can bid, and configures how the auction close time can be extended. Registered suppliers review available auctions and submit quotations. The application calculates each quotation's total, maintains a supplier leaderboard, and records important auction events.

The platform is intended for procurement workflows where multiple suppliers quote for the same requirement and price competition should remain transparent and traceable. The sample quotation fields are oriented towards freight and logistics procurement, but the auction workflow is implemented as an RFQ-based application.

### How the auction works

1. A buyer creates an RFQ with a unique reference, service date, bid start time, initial close time, and forced close deadline.
2. The buyer selects a trigger condition, a final trigger window (`X` minutes), and an extension duration (`Y` minutes).
3. Suppliers submit a quotation containing freight, origin, and destination charges, plus carrier and transit details.
4. The backend calculates the total bid and compares it with that supplier's previous best bid. A new bid is accepted only when it is strictly lower.
5. The leaderboard uses each supplier's lowest accepted bid. If two suppliers have the same total, the earlier submission is ranked first.
6. A qualifying event in the configured trigger window may extend the current close time by `Y` minutes. The resulting close time can never exceed the forced close deadline.

Auction status is derived from UTC timestamps by the backend. It does not depend on a browser remaining open or a scheduled background worker running.

---

## ✨ Features

| Feature                       | Description                                                                                 | Implemented behavior                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buyer and supplier accounts   | Separate registration and sign-in flows for procurement buyers and suppliers.               | Passwords are hashed with bcrypt; the API issues JWT access tokens and enforces role-specific operations.                                                                                |
| RFQ creation                  | Buyers define the procurement requirement and auction schedule.                             | Stores RFQ name, unique reference ID, service date, start time, initial close time, and forced close time.                                                                               |
| Configurable extension rules  | Buyers choose how a late-auction event can extend bidding.                                  | Supports `bid_received`, `any_rank_change`, and `l1_rank_change` trigger types, with configurable `X` and `Y` minute values.                                                             |
| Supplier quotations           | Suppliers submit a structured quotation for an active auction.                              | Captures carrier name, freight charges, origin charges, destination charges, transit time, and quote validity.                                                                           |
| Server-side total calculation | The API calculates the authoritative quotation amount.                                      | `total_bid_amount = freight_charges + origin_charges + destination_charges`, using Python `Decimal` and database `NUMERIC(14, 2)`.                                                       |
| Own-best-bid validation       | Prevents a supplier from replacing their best quote with an equal or higher total.          | Each accepted bid must be strictly lower than that supplier's previous lowest accepted bid for the RFQ.                                                                                  |
| Supplier leaderboard          | Ranks suppliers by their best accepted quotation.                                           | Shows `L1`, `L2`, `L3`, and subsequent ranks; equal totals are ordered by submission time, then bid ID.                                                                                  |
| Bid history                   | Preserves the sequence of accepted supplier quotations.                                     | Each accepted bid is inserted as a new record; historical bid rows are not overwritten by later submissions.                                                                             |
| Automatic auction extensions  | Applies the configured extension rule when a qualifying event occurs in the trigger window. | Adds `Y` minutes to the current close time and caps it at `forced_bid_close_at`.                                                                                                         |
| Activity log                  | Provides an auction-level event history.                                                    | Records RFQ creation, bid submission, rank/L1 changes, extensions, and the forced-close cap event.                                                                                       |
| Live auction status           | Displays scheduled, active, and completed auction states.                                   | The API derives `Scheduled`, `Active`, `Closed`, or `Force Closed` from UTC schedule timestamps on each relevant request.                                                                |
| Buyer dashboard               | Summarizes auctions created by the buyer.                                                   | Displays role-aware auction and activity metrics, with recent RFQs.                                                                                                                      |
| Supplier dashboard            | Summarizes auctions and the supplier's participation.                                       | Displays participation, bid, and L1-position metrics, along with recent auctions.                                                                                                        |
| Auction discovery             | Helps authenticated users find auctions.                                                    | Supports text search, status filtering, and sorting by close time, lowest bid, or creation date.                                                                                         |
| Live auction details          | Keeps the detail view current during bidding.                                               | Refreshes auction details, leaderboard, bid history, and activity through REST requests every 8 seconds. The countdown display ticks every second and uses the API's server time offset. |
| Responsive application shell  | Provides navigation for desktop and smaller screens.                                        | Uses a sidebar, mobile navigation drawer, and role-aware navigation items.                                                                                                               |

---

## 🧭 Application Overview

| Page / Route           | Available to  | Purpose                                                                                    |
| ---------------------- | ------------- | ------------------------------------------------------------------------------------------ |
| `/register`            | Public        | Create a buyer or supplier account.                                                        |
| `/login`               | Public        | Sign in and receive an access token.                                                       |
| `/dashboard`           | Authenticated | Show the buyer dashboard or supplier dashboard based on the signed-in user's role.         |
| `/auctions`            | Authenticated | Browse, search, filter, and sort RFQs and auctions.                                        |
| `/auctions/:rfqId`     | Authenticated | Review auction details, the supplier leaderboard, bid history, schedule, and activity log. |
| `/auctions/:rfqId/bid` | Suppliers     | Submit a quotation for an eligible active auction.                                         |
| `/rfqs/new`            | Buyers        | Create an RFQ and configure the auction extension behavior.                                |

### Main user workflows

**Buyer workflow**

1. Register or sign in with the buyer role.
2. Open **Create RFQ** and enter the procurement details.
3. Configure the bid start, initial close, forced close, trigger window, extension duration, and trigger type.
4. Review the auction from the dashboard or auction listing.
5. Open the auction detail view to follow bids, supplier ranks, and the activity log.

**Supplier workflow**

1. Register or sign in with the supplier role.
2. Browse the available RFQs and open an auction.
3. Review the current close time, leaderboard, and bid history.
4. Submit a quotation while the auction is active. A supplier's new total must improve on their own previous best total.
5. Review the updated rank and any extension result on the auction detail page.

There is no supplier invitation or buyer approval workflow in the current implementation. Registered suppliers can browse the authenticated auction listing and participate in active auctions, subject to the bidding rules.

---

## 🖥️ Live Demo

The Auction RFQ application is deployed and accessible online.

**[🚀 Open Live Application](https://auction-rfq.vercel.app/login)**

The frontend can also be previewed locally by following the [Local Development Setup](#-local-development-setup).

---

## 🧰 Technology Stack

| Layer                   | Technology                        | Role in the project                                                                                                                                                                                           |
| ----------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend                | React 18                          | Component-based user interface and application state.                                                                                                                                                         |
| Frontend tooling        | Vite 6                            | Local development server and production bundling.                                                                                                                                                             |
| Routing                 | React Router 6                    | Client-side navigation and protected page routes.                                                                                                                                                             |
| HTTP client             | Axios                             | Calls the FastAPI REST endpoints and attaches the bearer token.                                                                                                                                               |
| Icons                   | Lucide React                      | Interface icons.                                                                                                                                                                                              |
| Styling                 | CSS                               | Application styles and shared CSS variables; no UI component framework is listed in the frontend dependencies.                                                                                                |
| Backend runtime         | Python 3.11+                      | Backend application runtime.                                                                                                                                                                                  |
| API framework           | FastAPI                           | REST endpoints, dependency injection, validation integration, and interactive API documentation.                                                                                                              |
| ORM                     | SQLAlchemy 2                      | Database models, queries, relationships, and transaction handling.                                                                                                                                            |
| Validation and settings | Pydantic 2 / pydantic-settings    | Request and response schemas and environment-based application settings.                                                                                                                                      |
| Database migrations     | Alembic                           | Versioned schema migrations.                                                                                                                                                                                  |
| Authentication          | PyJWT and bcrypt                  | Signed JWT access tokens and password hashing/verification.                                                                                                                                                   |
| PostgreSQL driver       | psycopg 3                         | PostgreSQL connectivity through SQLAlchemy.                                                                                                                                                                   |
| Database                | PostgreSQL or SQLite              | PostgreSQL is the intended relational database; SQLite is the default local fallback and is also used by the automated test fixtures. The project documentation describes Neon as a hosted PostgreSQL option. |
| Testing                 | Pytest, FastAPI TestClient, HTTPX | Backend business-logic and API tests.                                                                                                                                                                         |
| Fonts                   | Google Fonts (Inter)              | Loads the Inter font from the Google Fonts stylesheet referenced by the frontend HTML.                                                                                                                        |

The backend dependencies are declared in `backend/requirements.txt`. Frontend dependency ranges and the npm lockfile are declared in `frontend/package.json` and `frontend/package-lock.json` respectively.

---

## 🏗️ System Architecture

The browser communicates with the FastAPI application through a REST API. The backend validates requests, authenticates the caller, applies role checks, and delegates business rules to service modules. SQLAlchemy persists users, RFQs, bids, and activity events in the configured relational database.

```mermaid
flowchart LR
    U[Buyer or Supplier Browser]
    FE[React 18 + Vite Frontend]
    AX[Axios REST Client]
    API[FastAPI Application]
    AUTH[JWT Authentication and Role Dependencies]
    SVC[RFQ, Bid, Ranking, Extension and Dashboard Services]
    ORM[SQLAlchemy ORM]
    DB[(PostgreSQL Database)]
    SQLITE[(SQLite Local / Test Database)]
    FONT[Google Fonts - Inter]

    U --> FE
    FE --> AX
    AX -->|HTTP JSON + Bearer Token| API
    API --> AUTH
    AUTH --> SVC
    SVC --> ORM
    ORM --> DB
    ORM -.->|Alternative configuration| SQLITE
    FE -.-> FONT
```

### Bid submission and extension flow

```mermaid
sequenceDiagram
    autonumber
    participant Supplier
    participant API as FastAPI Bid Endpoint
    participant Service as Bid Service
    participant Rank as Ranking Service
    participant Extension as Extension Service
    participant DB as Relational Database

    Supplier->>API: POST /api/rfqs/{id}/bids
    API->>API: Validate JWT and supplier role
    API->>Service: submit_bid(rfq_id, payload, supplier)
    Service->>DB: Load RFQ (FOR UPDATE on PostgreSQL)
    Service->>Service: Derive current auction status
    Service->>Service: Calculate total with Decimal
    Service->>DB: Load existing bids
    Service->>Service: Check new total is lower than supplier's own best
    Service->>Rank: Build leaderboard before submission
    Service->>DB: Insert new immutable bid record
    Service->>Rank: Build leaderboard after submission
    Rank-->>Service: Rank and L1 comparison
    Service->>Extension: Evaluate trigger window and trigger condition
    Extension-->>Service: Extension decision
    opt Extension qualifies and current close can advance
        Service->>DB: Update current close time and extension count
    end
    Service->>DB: Insert bid, rank and extension activity events
    Service->>DB: Commit transaction
    Service-->>API: Bid, rank and extension result
    API-->>Supplier: 201 Created
```

### Important auction rules

#### Extension trigger conditions

The trigger window is evaluated against the **current** close time, including any extensions already applied:

| Trigger value     | Extension condition                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `bid_received`    | An accepted bid is submitted during the final `X` minutes.                                         |
| `any_rank_change` | An accepted bid during the final `X` minutes changes at least one supplier's leaderboard position. |
| `l1_rank_change`  | An accepted bid during the final `X` minutes changes the identity of the L1 (lowest) supplier.     |

The window is inclusive at its start and exclusive at the current close time: `[current_bid_close_at - X, current_bid_close_at)`. When a trigger qualifies, the next close time is calculated as:

```text
new_close_time = min(current_bid_close_at + extension_duration, forced_bid_close_at)
```

If the auction is already at its forced close time, it cannot be extended further.

#### Ranking and bid acceptance

- The leaderboard contains one entry per supplier: that supplier's lowest accepted bid for the RFQ.
- The total bid is the sum of freight, origin, and destination charges.
- A supplier can submit another bid only when its total is strictly lower than their own previous best total.
- Equal totals across suppliers are ordered by earlier `submitted_at`, then by lower bid ID.
- Accepted bid records are retained as history; the leaderboard is calculated from those records.

#### Time and concurrency behavior

- Auction schedule timestamps are normalized to UTC in the backend.
- The API includes `server_time` in the RFQ detail response so the frontend can offset its countdown display from the server clock.
- Auction status is derived from the start, current close, and forced close timestamps when the API builds auction responses.
- On PostgreSQL, bid submission loads the RFQ with `SELECT ... FOR UPDATE` before applying the bid and extension logic. SQLite does not provide the same PostgreSQL row-level locking behavior.
- The application uses 8-second REST polling on the auction detail page; it does not use WebSockets or a background scheduler for auction closure.

---

## 📁 Repository Structure

The following tree reflects the files present in this repository archive. Generated files such as `node_modules`, `.venv`, and build output are excluded by `.gitignore` and are not part of the source archive.

```text
auction-rfq-main/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── activity.py
│   │   │   ├── auth.py
│   │   │   ├── bids.py
│   │   │   ├── dashboard.py
│   │   │   ├── deps.py
│   │   │   ├── health.py
│   │   │   └── rfqs.py
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   └── time_utils.py
│   │   ├── db/
│   │   │   ├── __init__.py
│   │   │   ├── base.py
│   │   │   ├── seed.py
│   │   │   └── session.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── activity.py
│   │   │   ├── bid.py
│   │   │   ├── enums.py
│   │   │   ├── rfq.py
│   │   │   └── user.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── activity.py
│   │   │   ├── auth.py
│   │   │   ├── bid.py
│   │   │   ├── dashboard.py
│   │   │   └── rfq.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── auth_service.py
│   │   │   ├── bid_service.py
│   │   │   ├── dashboard_service.py
│   │   │   ├── extension_service.py
│   │   │   ├── ranking_service.py
│   │   │   └── rfq_service.py
│   │   └── main.py
│   ├── migrations/
│   │   ├── versions/
│   │   │   └── 0001_initial_schema.py
│   │   ├── env.py
│   │   └── script.py.mako
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_api.py
│   │   └── test_auction_logic.py
│   ├── alembic.ini
│   ├── pytest.ini
│   └── requirements.txt
├── docs/
│   ├── DATABASE_SCHEMA.md
│   └── HLD.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   └── useCountdown.js
│   │   ├── layouts/
│   │   │   └── AppLayout.jsx
│   │   ├── pages/
│   │   │   ├── AuctionDetailsPage.jsx
│   │   │   ├── AuctionListingPage.jsx
│   │   │   ├── BuyerDashboardPage.jsx
│   │   │   ├── CreateRFQPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── SubmitBidPage.jsx
│   │   │   └── SupplierDashboardPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   ├── app.css
│   │   │   └── variables.css
│   │   ├── utils/
│   │   │   └── format.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

### Key backend modules

| Path                           | Responsibility                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `backend/app/api/`             | FastAPI route definitions for authentication, RFQs, bidding, dashboards, activity, and health checks.              |
| `backend/app/api/deps.py`      | Resolves the bearer token to a database user and provides buyer/supplier role dependencies.                        |
| `backend/app/core/`            | Runtime configuration, password/JWT helpers, and UTC date-time utilities.                                          |
| `backend/app/db/`              | SQLAlchemy metadata, database session setup, and optional demo-data seeding.                                       |
| `backend/app/models/`          | SQLAlchemy models for users, RFQs, bids, and auction activity.                                                     |
| `backend/app/schemas/`         | Pydantic input and output models.                                                                                  |
| `backend/app/services/`        | Application logic for authentication, RFQ lifecycle, bid submission, ranking, extensions, and dashboard summaries. |
| `backend/migrations/`          | Alembic environment and the initial database schema migration.                                                     |
| `backend/tests/`               | API and auction business-rule tests.                                                                               |
| `frontend/src/pages/`          | Application screens for buyers and suppliers.                                                                      |
| `frontend/src/context/`        | Client-side authentication state and token restoration.                                                            |
| `frontend/src/services/api.js` | Shared Axios client, bearer-token injection, and API method wrappers.                                              |

---

## 🚀 Local Development Setup

### Prerequisites

| Tool     | Version / requirement                                                               |
| -------- | ----------------------------------------------------------------------------------- |
| Python   | 3.11 or later recommended.                                                          |
| Node.js  | 18 or later.                                                                        |
| npm      | Included with Node.js; the repository includes `package-lock.json`.                 |
| Database | PostgreSQL for a shared or production-like setup, or SQLite for a simple local run. |
| Git      | Required to clone the repository.                                                   |

### 1. Clone the repository

Replace the placeholder with the actual Git repository URL:

```bash
git clone <YOUR_REPOSITORY_URL>
cd auction-rfq-main
```

### 2. Configure and install the backend

From the repository root, create and activate a virtual environment.

**Windows PowerShell**

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

**Linux / macOS**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 3. Configure backend environment variables

The repository does not currently include a `backend/.env.example` file. Create a file named `.env` inside the `backend` directory and add the settings below. The values shown are placeholders for local development; replace the database URL and secret before using a deployed environment.

```env
# SQLite works without a separately installed database server.
# For PostgreSQL, use the connection string supplied by your database provider.
DATABASE_URL=sqlite:///./auction_rfq_dev.db

# Replace this value with a strong, randomly generated secret.
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
FRONTEND_ORIGIN=http://localhost:5173
```

To generate a random secret using Python:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

The settings are read by `backend/app/core/config.py`. If `DATABASE_URL` is omitted, the application falls back to `sqlite:///./auction_rfq_dev.db`. PostgreSQL URLs beginning with `postgres://` or `postgresql://` are normalized to use the SQLAlchemy `psycopg` driver.

For PostgreSQL, use a provider-issued URL, for example:

```env
DATABASE_URL=postgresql://<USER>:<PASSWORD>@<HOST>/<DATABASE>?sslmode=require
```

Keep real passwords and secrets out of Git. The root `.gitignore` excludes `.env` files.

### 4. Create or upgrade the database schema

Run the Alembic migration from the `backend` directory while the virtual environment is active:

```bash
alembic upgrade head
```

This applies the migration in `backend/migrations/versions/0001_initial_schema.py` to the database selected by `DATABASE_URL`.

### 5. (Optional) Load demo data

The seed script creates sample buyer and supplier accounts and example auctions. Run it from the `backend` directory:

```bash
python -m app.db.seed
```

The seed script creates missing demo records and leaves records with the same demo email addresses or RFQ reference IDs in place. It also calls SQLAlchemy `create_all` for the registered models. Use it only with a development database, not a production database.

**Demo accounts created by the seed script**

| Role       | Email                 | Password           |
| ---------- | --------------------- | ------------------ |
| Buyer      | `buyer@demo.com`      | `BuyerPass123!`    |
| Supplier A | `supplier.a@demo.com` | `SupplierPass123!` |
| Supplier B | `supplier.b@demo.com` | `SupplierPass123!` |
| Supplier C | `supplier.c@demo.com` | `SupplierPass123!` |

These are fixed demonstration credentials in the source code. They are not suitable for production or for any database exposed to untrusted users.

### 6. Start the backend API

From the `backend` directory, with the virtual environment active:

```bash
uvicorn app.main:app --reload --port 8000
```

The API is now available at:

| Resource      | URL                                |
| ------------- | ---------------------------------- |
| API root      | `http://localhost:8000/`           |
| API base path | `http://localhost:8000/api`        |
| Swagger UI    | `http://localhost:8000/docs`       |
| ReDoc         | `http://localhost:8000/redoc`      |
| Health check  | `http://localhost:8000/api/health` |

### 7. Install and configure the frontend

Open a second terminal at the repository root.

```bash
cd frontend
npm ci
```

The frontend defaults to `http://localhost:8000/api` when `VITE_API_BASE_URL` is not set. To override it, create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

Then start the Vite development server:

```bash
npm run dev
```

Open `http://localhost:5173` in the browser and register a buyer or supplier account, or use one of the local demo accounts after seeding.

### 8. Build the frontend for production

From the `frontend` directory:

```bash
npm run build
```

Vite writes the production bundle to `frontend/dist/`. To serve that build locally for a preview:

```bash
npm run preview
```

### Useful development commands

| Location    | Command                                     | Purpose                                                       |
| ----------- | ------------------------------------------- | ------------------------------------------------------------- |
| `backend/`  | `uvicorn app.main:app --reload --port 8000` | Start the FastAPI development server.                         |
| `backend/`  | `alembic upgrade head`                      | Apply database migrations.                                    |
| `backend/`  | `python -m app.db.seed`                     | Add optional demo users and auction data.                     |
| `backend/`  | `pytest -v`                                 | Run backend tests.                                            |
| `frontend/` | `npm ci`                                    | Install exact frontend dependency versions from the lockfile. |
| `frontend/` | `npm run dev`                               | Start the Vite development server.                            |
| `frontend/` | `npm run build`                             | Create a production frontend bundle.                          |
| `frontend/` | `npm run preview`                           | Preview the production bundle locally.                        |

---

## 🔐 Environment Variables

The application uses Pydantic Settings for backend configuration and Vite environment variables for the frontend. The repository does **not** currently include `.env.example` files; the tables below reflect the variables read by the source code.

### Backend (`backend/.env`)

| Variable                      | Purpose                                                                                     | Example                                                      | Required?                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                | SQLAlchemy database connection URL. PostgreSQL URLs are normalized to the `psycopg` driver. | `postgresql://<USER>:<PASSWORD>@<HOST>/<DB>?sslmode=require` | Optional for local SQLite; set for PostgreSQL or deployment.                                            |
| `SECRET_KEY`                  | Secret used to sign and verify JWT access tokens.                                           | `<GENERATE_A_RANDOM_SECRET>`                                 | Has a development fallback, but **must be explicitly set to a strong secret in deployed environments**. |
| `ALGORITHM`                   | JWT signing algorithm.                                                                      | `HS256`                                                      | Optional; defaults to `HS256`.                                                                          |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token lifetime in minutes.                                                           | `60`                                                         | Optional; defaults to `60`.                                                                             |
| `FRONTEND_ORIGIN`             | Comma-separated list of allowed frontend origins for CORS.                                  | `http://localhost:5173`                                      | Optional; defaults to `http://localhost:5173`.                                                          |

### Frontend (`frontend/.env`)

| Variable            | Purpose                                                                                                       | Example                     | Required?                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------- |
| `VITE_API_BASE_URL` | Base URL used by the Axios API client. The frontend appends endpoint paths such as `/auth/login` and `/rfqs`. | `http://localhost:8000/api` | Optional; defaults to `http://localhost:8000/api`. |

**Important:** Vite variables prefixed with `VITE_` are included in the client-side build. Do not place passwords, JWT signing secrets, database credentials, or other private values in frontend environment variables.

---

## 🔌 API Documentation

FastAPI generates interactive API documentation from the registered routes and Pydantic schemas:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

The API base path is `/api`. Unless marked **Public**, endpoints below require an `Authorization: Bearer <access_token>` header.

### Authentication

| Method | Endpoint             | Access        | Description                                                    |
| ------ | -------------------- | ------------- | -------------------------------------------------------------- |
| `POST` | `/api/auth/register` | Public        | Create a buyer or supplier account and return an access token. |
| `POST` | `/api/auth/login`    | Public        | Validate credentials and return an access token.               |
| `GET`  | `/api/auth/me`       | Authenticated | Return the current user's public profile.                      |

### RFQs and auctions

| Method | Endpoint             | Access        | Description                                                                                                 |
| ------ | -------------------- | ------------- | ----------------------------------------------------------------------------------------------------------- |
| `POST` | `/api/rfqs`          | Buyer         | Create an RFQ and configure its auction schedule and extension rules.                                       |
| `GET`  | `/api/rfqs`          | Authenticated | List auctions, with optional search, status filter, sorting, and creator filter.                            |
| `GET`  | `/api/rfqs/{rfq_id}` | Authenticated | Return RFQ details, live status, server time, L1 supplier, and the current user's best bid when applicable. |

`GET /api/rfqs` supports these query parameters:

| Parameter | Accepted values / behavior                                                                  |
| --------- | ------------------------------------------------------------------------------------------- |
| `search`  | Optional text matched against RFQ name or reference ID.                                     |
| `status`  | `Scheduled`, `Active`, `Closed`, or `Force Closed`.                                         |
| `sort_by` | `close_asc` (default), `close_desc`, `lowest_bid_asc`, `lowest_bid_desc`, or `newest`.      |
| `mine`    | Boolean; when `true`, filters RFQs to those whose `buyer_id` matches the current user's ID. |

### Bidding, leaderboard, and activity

| Method | Endpoint                         | Access        | Description                                                                    |
| ------ | -------------------------------- | ------------- | ------------------------------------------------------------------------------ |
| `POST` | `/api/rfqs/{rfq_id}/bids`        | Supplier      | Submit a quotation to an active auction.                                       |
| `GET`  | `/api/rfqs/{rfq_id}/bids`        | Authenticated | Return accepted bids for the RFQ, ordered by total amount and submission time. |
| `GET`  | `/api/rfqs/{rfq_id}/leaderboard` | Authenticated | Return the supplier leaderboard based on each supplier's best bid.             |
| `GET`  | `/api/rfqs/{rfq_id}/activity`    | Authenticated | Return the RFQ activity events in reverse chronological order.                 |

### Dashboard and health

| Method | Endpoint                 | Access        | Description                                                               |
| ------ | ------------------------ | ------------- | ------------------------------------------------------------------------- |
| `GET`  | `/api/dashboard/summary` | Authenticated | Return role-aware dashboard metrics and recent auctions.                  |
| `GET`  | `/api/health`            | Public        | Return application status, database connectivity status, and server time. |
| `GET`  | `/`                      | Public        | Return a small API status response with documentation and health paths.   |

### Authentication format

The frontend stores the returned JWT in browser `localStorage` under the key `rfq_auth_token`. The shared Axios request interceptor adds it to protected requests:

```http
Authorization: Bearer <access_token>
```

The backend verifies the token, loads the associated user, and then applies the appropriate buyer or supplier role dependency for restricted actions.

### Example: register a buyer

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "full_name": "Aarav Mehta",
  "email": "aarav@example.com",
  "password": "replace-with-a-secure-password",
  "role": "buyer",
  "company_name": "Example Manufacturing"
}
```

The response contains `access_token`, `token_type`, and a `user` object. The public user response does not include the stored password hash.

### Example: create an RFQ

```http
POST /api/rfqs
Authorization: Bearer <access_token>
Content-Type: application/json
```

```json
{
  "rfq_name": "Mumbai to Rotterdam - 40ft HC FCL",
  "reference_id": "RFQ-2030-001",
  "pickup_service_date": "2030-04-10",
  "bid_start_at": "2030-03-12T10:00:00+00:00",
  "bid_close_at": "2030-03-12T11:00:00+00:00",
  "forced_bid_close_at": "2030-03-12T11:30:00+00:00",
  "trigger_window_minutes": 10,
  "extension_duration_minutes": 5,
  "extension_trigger_type": "l1_rank_change"
}
```

The request schema requires the start time to be before the initial close and the forced close to be later than the initial close. The trigger window and extension duration must be positive and no greater than 1,440 minutes.

### Example: submit a supplier quotation

```http
POST /api/rfqs/42/bids
Authorization: Bearer <supplier_access_token>
Content-Type: application/json
```

```json
{
  "carrier_name": "Example Ocean Line",
  "freight_charges": "98000.00",
  "origin_charges": "14500.00",
  "destination_charges": "11500.00",
  "transit_time_days": 24,
  "quote_validity": "2030-04-10"
}
```

The backend calculates `total_bid_amount`; clients cannot choose the authoritative total. The response includes the created bid, the supplier's new rank, rank/L1 change flags, whether the auction was extended, and the previous/current/forced close timestamps.

### Common response status codes

| Status                     | Meaning in this API                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `201 Created`              | Account, RFQ, or bid created successfully.                                                             |
| `400 Bad Request`          | Bidding is not currently allowed, or the supplier's new total does not improve on their previous best. |
| `401 Unauthorized`         | Missing, invalid, or expired bearer token, or invalid login credentials.                               |
| `403 Forbidden`            | Authenticated user does not have the required role.                                                    |
| `404 Not Found`            | Requested RFQ does not exist.                                                                          |
| `409 Conflict`             | Duplicate account email or RFQ reference ID.                                                           |
| `422 Unprocessable Entity` | Request body or query parameter validation failed.                                                     |

---

## 🗄️ Database Design

BidLedger uses SQLAlchemy models and Alembic migrations. The current schema consists of four main tables.

### Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ RFQS : creates
    USERS ||--o{ BIDS : submits
    RFQS ||--o{ BIDS : receives
    RFQS ||--o{ AUCTION_ACTIVITIES : records
    BIDS o|--o{ AUCTION_ACTIVITIES : references

    USERS {
        int id PK
        string full_name
        string email UK
        string password_hash
        string role
        string company_name
        datetime created_at
    }

    RFQS {
        int id PK
        string rfq_name
        string reference_id UK
        int buyer_id FK
        date pickup_service_date
        datetime bid_start_at
        datetime initial_bid_close_at
        datetime current_bid_close_at
        datetime forced_bid_close_at
        int trigger_window_minutes
        int extension_duration_minutes
        string extension_trigger_type
        string status
        int extension_count
        datetime created_at
        datetime updated_at
    }

    BIDS {
        int id PK
        int rfq_id FK
        int supplier_id FK
        string carrier_name
        decimal freight_charges
        decimal origin_charges
        decimal destination_charges
        decimal total_bid_amount
        int transit_time_days
        date quote_validity
        datetime submitted_at
    }

    AUCTION_ACTIVITIES {
        int id PK
        int rfq_id FK
        int bid_id FK
        string event_type
        string description
        datetime previous_close_time
        datetime new_close_time
        datetime created_at
    }
```

### Main tables

| Table                | Purpose                                                 | Important fields and relationships                                                                                                   |
| -------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `users`              | Stores buyer and supplier accounts.                     | `email` is unique; `role` is `buyer` or `supplier`; `password_hash` stores the bcrypt hash.                                          |
| `rfqs`               | Stores RFQ data, schedule, and extension configuration. | `buyer_id` references `users.id`; `reference_id` is unique; includes initial/current/forced close timestamps and extension settings. |
| `bids`               | Stores accepted supplier quotations.                    | `rfq_id` references `rfqs.id`; `supplier_id` references `users.id`; monetary columns use `NUMERIC(14, 2)`.                           |
| `auction_activities` | Stores the chronological auction event log.             | `rfq_id` references `rfqs.id`; nullable `bid_id` references the related bid when applicable.                                         |

### Data and integrity rules

- Monetary values use `NUMERIC(14, 2)` in the relational schema and `Decimal` in Python.
- Auction schedule timestamps use timezone-aware datetime columns and are normalized to UTC by backend utilities and request validators.
- RFQ reference IDs and user email addresses are unique.
- Database check constraints enforce positive trigger/extension durations, valid RFQ schedule ordering, non-negative bid charges, and positive transit duration.
- Deleting an RFQ cascades to its bids and activity records; supplier and buyer references use restrictive deletion behavior as declared in the models.
- An activity's bid reference is nullable and uses `ON DELETE SET NULL`.

See [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) for the schema details and [`docs/HLD.md`](docs/HLD.md) for the existing design notes and request flow.

---

## 🧪 Testing

Backend tests are located in `backend/tests/` and use Pytest with FastAPI's `TestClient`. The fixtures create an isolated in-memory SQLite database for each test; the test suite does not require a running PostgreSQL instance.

The repository contains 10 test functions:

- `test_api.py` covers the health endpoint, authentication flow, duplicate registration, role protection, RFQ creation, bid submission, and related API responses.
- `test_auction_logic.py` covers trigger-window behavior, all extension trigger types, forced-close capping, auction state checks, the supplier own-best rule, and leaderboard tie-breaking.

Run the backend tests from the `backend` directory with its virtual environment active:

```bash
pytest -v
```

The frontend `package.json` currently defines `dev`, `build`, and `preview` scripts only. No frontend unit-test or end-to-end test script is included in this repository snapshot.

---

## ☁️ Deployment

The repository contains the application code and database migration needed to deploy the services, but it does **not** include a platform-specific deployment configuration. No Dockerfile, Docker Compose file, CI/CD workflow, hosting manifest, or live application URL was present in the archive. The steps below describe the configuration the application requires; they do not imply that a deployment is already running.

### Deployment components

| Component      | Application requirement                                          | Configuration to provide                                                                                                                                                        |
| -------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend       | Build the React app with Vite.                                   | Run `npm ci` and `npm run build`; publish the generated `frontend/dist/` files on a static hosting service. Set `VITE_API_BASE_URL` to the deployed API base URL at build time. |
| Backend        | Run the FastAPI ASGI application.                                | Install `backend/requirements.txt` and run `uvicorn app.main:app --host 0.0.0.0 --port <PORT>` from the `backend` directory, using the platform's assigned port.                |
| Database       | PostgreSQL is the intended shared/production database.           | Provision a PostgreSQL database, set `DATABASE_URL`, and run `alembic upgrade head` before serving traffic. The project docs describe Neon as a hosted PostgreSQL option.       |
| CORS           | FastAPI uses `FRONTEND_ORIGIN` to build its allowed-origin list. | Set it to the exact deployed frontend origin. Multiple origins can be comma-separated.                                                                                          |
| Authentication | JWT signing uses `SECRET_KEY` and `ALGORITHM`.                   | Provide a strong private `SECRET_KEY`; do not rely on the development fallback.                                                                                                 |

### Production deployment checklist

- [ ] Provision a managed PostgreSQL database and store its connection string as a backend secret.
- [ ] Configure `SECRET_KEY`, `DATABASE_URL`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `ALGORITHM`, and `FRONTEND_ORIGIN` for the backend environment.
- [ ] Run `alembic upgrade head` against the production database as part of the release process.
- [ ] Build the frontend with `VITE_API_BASE_URL` pointing to the production API base URL.
- [ ] Configure static hosting to serve the frontend's `index.html` for client-side routes such as `/auctions` and `/dashboard`.
- [ ] Configure HTTPS at the hosting or reverse-proxy layer.
- [ ] Confirm the health endpoint reports a connected database before directing users to the application.
- [ ] Do not run the demo seed script against production data.

---

## 🛡️ Security Considerations

### Implemented protections

- **Password hashing:** Passwords are hashed with bcrypt before they are stored.
- **JWT authentication:** Protected endpoints require a bearer token signed with the configured algorithm and secret. Tokens contain the user ID, role claim, issue time, and expiration time.
- **Database-backed user resolution:** The API decodes the token and loads the user record before allowing access to protected routes.
- **Role-based authorization:** Buyer-only RFQ creation and supplier-only bid submission are enforced in backend dependencies, not only by frontend route guards.
- **Request validation:** Pydantic schemas validate required fields, string lengths, email formats, numeric ranges, and RFQ schedule ordering.
- **Database constraints:** Unique keys, check constraints, and foreign keys protect important data relationships and values.
- **CORS configuration:** Allowed browser origins are controlled through `FRONTEND_ORIGIN`.
- **Secret-file exclusion:** `.env` files are excluded by the repository's `.gitignore`.

### Security considerations before production

- The backend configuration contains a development fallback for `SECRET_KEY`. Always set a strong, private production value.
- The frontend stores JWTs in `localStorage`. JavaScript running in the page can access this storage, so an XSS vulnerability could expose a token. A production threat model should review token storage and session design.
- The source does not include refresh-token rotation, a server-side token revocation flow, password reset, email verification, request rate limiting, or an invitation/approval workflow.
- The bids, leaderboard, and activity endpoints are available to any authenticated user. Per-buyer or per-supplier confidentiality rules for quotation data are not implemented in the current API.
- Demo account passwords are fixed in the seed source and must only be used with local demonstration data.
- HTTPS termination, secure hosting, database network restrictions, backups, monitoring, and production secret management must be configured in the deployment environment; they are not provisioned by this repository.

---

## 📝 Implementation Notes and Current Limitations

1. **No background auction scheduler:** Status is derived from the auction timestamps when API requests are processed. There is no Celery worker, cron process, or scheduled task in the repository.
2. **REST polling:** The auction detail screen fetches the RFQ, leaderboard, bid list, and activity log every 8 seconds. Real-time updates are not pushed over WebSockets.
3. **PostgreSQL concurrency behavior:** The bid service uses `SELECT ... FOR UPDATE` when its active database dialect is PostgreSQL. Do not assume SQLite provides the same row-level concurrency protection.
4. **Immutable accepted bids:** New accepted quotations are added as records. The service does not edit previous bid rows; each supplier's best bid is derived for ranking.
5. **Auction status values:** The API can return `Scheduled`, `Active`, `Closed`, or `Force Closed`. `Force Closed` is used when the current close has reached the forced deadline and that deadline has passed.
6. **Initial versus current close time:** `initial_bid_close_at` remains the originally configured close, while `current_bid_close_at` changes after successful extensions.
7. **Supplier discovery:** There is no invitation list or supplier-specific RFQ visibility configuration. All authenticated users can list RFQs, and the bid and activity read endpoints are not restricted to the buyer or participating supplier.
8. **Frontend configuration:** The API base URL defaults to `http://localhost:8000/api`; a deployed frontend must be built with the correct `VITE_API_BASE_URL` value.
9. **No bundled screenshots or deployment manifests:** The uploaded source contains no screenshot assets, container configuration, CI/CD pipeline, or confirmed public deployment URL.
10. **No frontend automated tests:** The current npm scripts contain development, build, and preview commands only. Backend tests are present.

---

## 🗺️ Future Roadmap

The following items are potential improvements and are not claims about existing functionality.

- [ ] Add supplier invitation and RFQ-specific participation controls.
- [ ] Introduce configurable quotation visibility and data isolation policies for buyers and suppliers.
- [ ] Add pagination for RFQ listings, bid history, leaderboard, and activity responses.
- [ ] Add frontend unit tests and end-to-end tests for buyer and supplier journeys.
- [ ] Add a push-based update mechanism for auction details to reduce polling.
- [ ] Add RFQ editing, cancellation, and explicit award/closure workflows.
- [ ] Add password recovery, email verification, token refresh/revocation, and API rate limiting.
- [ ] Add audit exports and downloadable bid comparison reports.
- [ ] Add a repeatable deployment pipeline, container configuration, and environment-specific release checks.
- [ ] Add monitoring and operational alerts for API availability and database connectivity.

---

## 🤝 Contributing

Contributions and improvements are welcome.

1. Fork the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/your-change
   ```
3. Make focused changes and add or update tests where applicable.
4. Run the backend test suite from `backend/` and the frontend production build from `frontend/`.
5. Commit your changes with a descriptive message:
   ```bash
   git add .
   git commit -m "Describe your change"
   ```
6. Push the branch and open a pull request with a summary, implementation notes, and test results.

Please avoid committing `.env` files, generated build output, local databases, or real credentials.

---

<div align="center">

### Built with React, FastAPI, SQLAlchemy, and PostgreSQL

**BidLedger** — bringing structured bidding, transparent supplier rankings, and traceable auction activity to RFQ procurement.

</div>
