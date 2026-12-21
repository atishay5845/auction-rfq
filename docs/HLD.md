# High-Level Design (HLD) — British Auction RFQ System

## 1. Overview

**BidLedger** is a full-stack procurement application implementing a **British Auction (Reverse Auction)** inside an RFQ (Request for Quotation) workflow. Buyers publish freight RFQs with configurable anti-sniping extension rules, and suppliers openly compete by submitting lower total quotations.

The architecture intentionally favors clarity, correctness, and maintainability over unnecessary distributed infrastructure.

---

## 2. System Architecture

```mermaid
flowchart TD
    User["Buyer / Supplier (Browser)"]
    FE["React Frontend (Vite + JavaScript)<br/>React Router · Axios · CSS Design System"]
    API["FastAPI Backend (REST API /api/*)<br/>JWT Auth · Pydantic Validation · Role Guards"]
    SVC["Business Logic / Services<br/>auth · rfq · ranking · extension · bid · dashboard"]
    ORM["SQLAlchemy ORM + Alembic Migrations"]
    DB[("Neon PostgreSQL<br/>(UTC timestamps · Numeric(14,2) money)")]

    User --> FE
    FE -- "HTTPS / REST JSON (Bearer JWT)<br/>+ 8s polling on auction details" --> API
    API --> SVC
    SVC --> ORM
    ORM --> DB
```

---

## 3. Major Components

### Frontend (`frontend/src/`)
- **`services/api.js`**: Central Axios instance attaching the JWT `Bearer` token and normalizing FastAPI validation/error responses.
- **`context/AuthContext.jsx`**: Manages login, registration, logout, and session restoration via `GET /api/auth/me`.
- **`layouts/AppLayout.jsx`**: Responsive sidebar + top bar shell adapting navigation items by user role (`buyer` vs `supplier`).
- **`hooks/useCountdown.js`**: Synchronizes the display countdown with `server_time` returned by the backend so client clock skew cannot mislead users.
- **Pages**:
  - `LoginPage` & `RegisterPage`
  - `BuyerDashboardPage` & `SupplierDashboardPage`
  - `CreateRFQPage` (buyer only)
  - `AuctionListingPage` (search, status filter, sort)
  - `AuctionDetailsPage` (countdown, trigger-window indicator, leaderboard, bid history, activity log, 8s REST polling)
  - `SubmitBidPage` (supplier only, live total calculation, confirmation modal, immediate extension feedback)

### Backend (`backend/app/`)
- **`api/`**: Thin FastAPI routers validating input/output with Pydantic and enforcing JWT auth + role dependencies (`require_buyer`, `require_supplier`).
- **`services/auth_service.py`**: User registration, duplicate email check, bcrypt password verification, JWT minting.
- **`services/rfq_service.py`**: RFQ creation, listing/filtering/sorting, and live UTC timestamp-based status derivation (`Scheduled`, `Active`, `Closed`, `Force Closed`).
- **`services/ranking_service.py`**: Computes the supplier leaderboard using each supplier's best (lowest) accepted bid with earliest-timestamp tie-breaking, and compares before/after snapshots to detect any rank change or L1 change.
- **`services/extension_service.py`**: Pure, independently testable British Auction extension evaluator supporting all three trigger types and forced-close capping.
- **`services/bid_service.py`**: Orchestrates the entire bid transaction with PostgreSQL row-level locking (`SELECT ... FOR UPDATE`), validates auction state and own-previous-best rule, inserts immutable `Bid` rows, evaluates extension rules, and appends `AuctionActivity` log records.
- **`services/dashboard_service.py`**: Aggregates role-specific KPI counts and recent/active auctions.
- **`models/` & `migrations/`**: SQLAlchemy 2.0 declarative models and Alembic schema migration `0001_initial_schema.py`.

---

## 4. Bid Submission & Extension Request Flow

```mermaid
sequenceDiagram
    participant S as Supplier (React)
    participant A as FastAPI /api/rfqs/{id}/bids
    participant B as bid_service
    participant R as ranking_service
    participant E as extension_service
    participant DB as Neon PostgreSQL

    S->>A: POST quote (carrier, freight, origin, dest, transit, validity)
    A->>A: Verify JWT & require_supplier
    A->>B: submit_bid(db, rfq_id, payload, supplier)
    B->>DB: BEGIN + SELECT rfq FOR UPDATE (on PostgreSQL)
    B->>B: Derive live status from UTC timestamps (reject if not Active)
    B->>B: Calculate total = freight + origin + dest (Decimal)
    B->>B: Enforce total < supplier's own previous best
    B->>R: Compute leaderboard BEFORE new bid
    B->>DB: INSERT immutable Bid record (flush)
    B->>R: Compute leaderboard AFTER new bid & compare ranks / L1
    B->>E: evaluate_extension(rfq, now, rank_comparison)
    alt Inside final X min AND trigger qualifies AND new_close > current_close
        B->>DB: UPDATE rfq.current_bid_close_at = min(current + Y, forced)
        B->>DB: INSERT AuctionActivity (auction_extended)
    end
    B->>DB: INSERT AuctionActivity (bid_submitted + rank/L1 event)
    B->>DB: COMMIT
    B-->>S: 201 Created (bid, new_rank, extended, reason, current_close_time)
```

---

## 5. Design Decisions & Trade-offs

1. **Timestamp-derived status instead of a background worker**: Avoids Redis/Celery/cron complexity while guaranteeing auctions close accurately at the exact UTC second even when zero browsers are open.
2. **REST + 8-second polling instead of WebSockets**: Sufficient for B2B RFQ bidding cadence and keeps deployment, debugging, and scaling straightforward.
3. **Immutable bid rows**: Every accepted bid is inserted as a new record. Full audit history is preserved separately from the computed leaderboard.
4. **PostgreSQL row-level locking (`SELECT ... FOR UPDATE`)**: Prevents concurrent bids near the closing deadline from overwriting `current_bid_close_at` or producing inconsistent rank comparisons.
5. **Decimal arithmetic end-to-end**: Charges and totals use `Decimal` in Python and `Numeric(14, 2)` in PostgreSQL to eliminate floating-point rounding errors.
