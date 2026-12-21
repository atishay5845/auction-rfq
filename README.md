# BidLedger — British Auction RFQ System

A complete full-stack web application implementing a **British Auction (Reverse Auction)** within an RFQ (Request for Quotation) procurement platform.

Built with **React + Vite (JavaScript)**, **FastAPI**, **SQLAlchemy ORM**, **Alembic**, and **Neon PostgreSQL**.

---

## Key Features

- **Role-based authentication** (Buyer & Supplier) using bcrypt password hashing and JWT tokens, enforced on the backend.
- **RFQ Creation & British Auction configuration**:
  - RFQ Name, unique Reference ID, Pickup/Service Date
  - UTC-stored Bid Start, Initial Bid Close, and Forced Bid Close timestamps
  - Trigger Window (`X` min), Extension Duration (`Y` min), and selectable trigger type:
    1. **Bid Received in Last X Minutes**
    2. **Any Supplier Rank Change in Last X Minutes**
    3. **Lowest Bidder (L1) Rank Change in Last X Minutes**
- **Supplier Quote Submission**:
  - Carrier Name, Freight Charges, Origin Charges, Destination Charges, Transit Time (days), Quote Validity
  - Automatic backend + live frontend calculation: `Total Bid = Freight + Origin + Destination` (exact `Decimal` / `NUMERIC(14,2)`)
  - Immutable historical bid records (accepted bids are never overwritten)
  - Reverse auction rule: each supplier's new bid must be strictly lower than their own previous best bid
- **British Auction Extension Engine (Backend)**:
  - Runs inside a DB transaction with PostgreSQL `SELECT ... FOR UPDATE` row-level locking
  - Evaluates the trigger window against the **current** close time (including prior extensions)
  - Caps extensions at `forced_bid_close_at` using `min(current_close + Y, forced_close)`
  - Avoids misleading extension logs once the forced deadline cap is already reached
- **Live Auction Status Derivation**:
  - `Scheduled`, `Active`, `Closed`, and `Force Closed` derived directly from authoritative UTC timestamps on every request (works accurately even with no browser open)
- **Supplier Leaderboard & Bid History**:
  - Leaderboard ranks each supplier's best accepted bid (`L1`, `L2`, `L3`, ...), breaking ties by earlier submission timestamp
  - Full bid history displayed separately, sorted by total price
- **Activity Log**:
  - Database-backed chronological log recording bid submissions, rank/L1 changes, and time extensions with previous/new close times and reasons
- **Responsive Procurement UI**:
  - Clean, understated B2B interface with desktop sidebar, mobile drawer, searchable/filterable/sortable auction listing, live server-synced countdown timer, and 8-second REST polling on auction details

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, JavaScript (no TS/TSX), React Router 6, Axios, Lucide React, organized CSS |
| **Backend** | Python, FastAPI, SQLAlchemy 2, Pydantic 2, Alembic, PyJWT, bcrypt, psycopg v3 |
| **Database** | PostgreSQL (hosted on Neon), `NUMERIC(14,2)` for money, `TIMESTAMPTZ` in UTC |
| **Testing** | Pytest, FastAPI TestClient (SQLite in-memory fixture for fast unit/API tests) |

---

## Folder Structure

```text
auction-rfq/
├── frontend/
│   ├── src/
│   │   ├── components/      # ProtectedRoute, StatusBadge
│   │   ├── context/         # AuthContext (JWT session)
│   │   ├── hooks/           # useCountdown (server-clock synced)
│   │   ├── layouts/         # AppLayout (responsive sidebar & topbar)
│   │   ├── pages/           # Login, Register, Buyer/Supplier Dashboards, Create RFQ,
│   │   │                    # Auction Listing, Auction Details, Submit Bid
│   │   ├── services/        # Central Axios API client (api.js)
│   │   ├── styles/          # variables.css, app.css
│   │   ├── utils/           # Currency, date/time, trigger metadata formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/             # FastAPI routers + auth/role dependencies
│   │   ├── core/            # config, security (bcrypt/JWT), time_utils
│   │   ├── db/              # base, session, optional seed.py
│   │   ├── models/          # SQLAlchemy models & enums
│   │   ├── schemas/         # Pydantic request/response schemas
│   │   ├── services/        # Business logic (auth, rfq, ranking, extension, bid, dashboard)
│   │   └── main.py
│   ├── migrations/          # Alembic env & initial schema migration
│   ├── tests/               # Business logic & API integration tests
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── .env.example
│   └── requirements.txt
├── docs/
│   ├── HLD.md
│   └── DATABASE_SCHEMA.md
├── INTERVIEW_GUIDE.md
├── TODO.md
└── README.md
```

---

## Prerequisites

- **Python** 3.11+ (tested on Python 3.14.7)
- **Node.js** 18+ and npm (tested on Node 22.20.0)
- A **Neon PostgreSQL** project/database connection string (free tier works great)

---

## Setup Instructions

### 1. Neon PostgreSQL Setup

1. Create a database in [Neon](https://neon.tech).
2. Copy the connection string (for example: `postgresql://USER:PASSWORD@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`).
3. You do **not** need to manually edit the scheme — the backend automatically normalizes `postgres://` and `postgresql://` URLs to `postgresql+psycopg://` for SQLAlchemy + psycopg v3.

### 2. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # On macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env              # On macOS/Linux: cp .env.example .env
```

Edit `backend/.env` and set your real values:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
SECRET_KEY=<generate-a-long-random-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=60
FRONTEND_ORIGIN=http://localhost:5173
```

Run database migrations:

```powershell
alembic upgrade head
```

*(Optional)* Seed sample demo accounts and realistic auctions for demonstration:

```powershell
python -m app.db.seed
```

Start the FastAPI server:

```powershell
uvicorn app.main:app --reload --port 8000
```

- API base URL: `http://localhost:8000/api`
- Swagger docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/api/health`

### 3. Frontend Setup

Open a second terminal:

```powershell
cd frontend
npm install
copy .env.example .env              # On macOS/Linux: cp .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Demo Accounts (after running `python -m app.db.seed`)

| Role | Email | Password |
|---|---|---|
| Buyer | `buyer@demo.com` | `BuyerPass123!` |
| Supplier A | `supplier.a@demo.com` | `SupplierPass123!` |
| Supplier B | `supplier.b@demo.com` | `SupplierPass123!` |
| Supplier C | `supplier.c@demo.com` | `SupplierPass123!` |

*(You can also register brand-new buyer and supplier accounts directly from `/register`.)*

---

## Running Tests & Build Checks

Backend tests (10 unit & API tests covering all 3 extension triggers, forced close capping, own-previous-best rule, tie-breaking, auth, and role enforcement):

```powershell
cd backend
.\.venv\Scripts\pytest -v
```

Frontend production build:

```powershell
cd frontend
npm run build
```

---

## Key API Endpoints

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & database health check |
| `POST` | `/api/auth/register` | Public | Register buyer or supplier |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |
| `POST` | `/api/rfqs` | Buyer | Create RFQ and auction config |
| `GET` | `/api/rfqs` | Authenticated | List auctions (supports `search`, `status`, `sort_by`, `mine`) |
| `GET` | `/api/rfqs/{rfq_id}` | Authenticated | Full RFQ detail with live status & `server_time` |
| `POST` | `/api/rfqs/{rfq_id}/bids` | Supplier | Submit quote, recalculate ranks, evaluate extension |
| `GET` | `/api/rfqs/{rfq_id}/bids` | Authenticated | All accepted bids sorted by price |
| `GET` | `/api/rfqs/{rfq_id}/leaderboard` | Authenticated | Best accepted bid per supplier (`L1`, `L2`, ...) |
| `GET` | `/api/rfqs/{rfq_id}/activity` | Authenticated | Chronological DB activity & extension log |
| `GET` | `/api/dashboard/summary` | Authenticated | Role-aware dashboard KPIs and recent auctions |

---

## Important Implementation Assumptions

- **Own previous best bid rule**: Each supplier's new accepted bid must be strictly lower than their own previous best bid. This enforces genuine downward reverse-auction competition while allowing higher-ranked suppliers to still submit competitive quotes.
- **No invitation workflow**: Any registered supplier may view and participate in active auctions.
- **UTC storage, local display**: All timestamps are normalized and stored in UTC on the backend. The frontend converts `datetime-local` inputs to UTC ISO strings and renders dates/times in the user's local timezone.
- **Status derived on read/write**: Auction status (`Scheduled`, `Active`, `Closed`, `Force Closed`) is calculated from stored UTC timestamps rather than a background cron worker. A natural close before `forced_bid_close_at` remains `Closed` even after the forced timestamp passes; `Force Closed` is specifically used when extensions pushed `current_bid_close_at` up to `forced_bid_close_at` and that deadline has passed.
- **First bid ranking event**: The very first accepted bid in an auction changes L1 from `None` to that supplier, so it qualifies as both a rank change and an L1 change if submitted inside the trigger window.

See also:
- [High-Level Design](docs/HLD.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Interview Guide](INTERVIEW_GUIDE.md)
- [Project TODO](TODO.md)
