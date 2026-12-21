# Interview Guide — British Auction RFQ System

A practical walkthrough aligned directly with the implemented code in this repository.

---

## 1. Two-Minute Project Explanation

> "I built **BidLedger**, a full-stack British Auction RFQ platform for freight procurement using **React + Vite (JavaScript)** on the frontend, **FastAPI + SQLAlchemy + Alembic** on the backend, and **Neon PostgreSQL** for storage.
>
> In a normal RFQ, suppliers send sealed quotes once and buyers pick a winner. In a **British Auction (reverse auction)**, suppliers see the live leaderboard (`L1`, `L2`, `L3`) and compete by lowering their total bid (`Freight + Origin + Destination`). To stop last-second sniping, the buyer configures a trigger window **X**, extension duration **Y**, and one of three trigger rules: _Any Bid Received_, _Any Supplier Rank Change_, or _L1 Rank Change_.
>
> Every time a supplier submits a quote, the backend locks the RFQ row in PostgreSQL with `SELECT ... FOR UPDATE`, derives the live auction status from UTC timestamps, enforces that the new bid is strictly lower than the supplier's previous best, inserts an immutable bid record, compares the before/after leaderboards, and runs a pure extension service function that adds **Y** minutes capped at the **forced bid close time**. All bids, rank shifts, and extensions are logged to PostgreSQL and displayed in the React UI with 8-second REST polling and a server-synced countdown."

---

## 2. What Problem It Solves

- **Normal RFQ**: Static, opaque, little incentive for price discovery.
- **British Auction RFQ**: Transparent, competitive downward bidding with automated anti-sniping extensions and a hard forced-close ceiling so auctions stay fair _and_ always finish on time.

---

## 3. Tech Stack & Why

- **React + Vite (JS)**: Fast dev/build tooling, clear component structure, no extra TypeScript compilation overhead as required by the assignment.
- **FastAPI + Pydantic**: Clean REST routing, automatic validation, built-in Swagger docs (`/docs`), crisp separation between schemas, routes, and services.
- **SQLAlchemy 2 + Alembic**: Type-safe ORM, portable schema migrations, exact `Numeric(14, 2)` support for currency.
- **Neon PostgreSQL**: Managed serverless Postgres supporting `TIMESTAMPTZ`, `CHECK` constraints, and `SELECT ... FOR UPDATE` row-level locking.
- **No Redis / WebSockets / Kafka / background workers**: Deliberately omitted. Status is derived from UTC timestamps on read/write, and 8-second REST polling keeps the UI fresh without infrastructure complexity.

---

## 4. Codebase Map (Where to Point During the Demo)

### Backend (`backend/app/`)

- `core/config.py`: Loads `.env` and normalizes `postgres://` / `postgresql://` URLs to `postgresql+psycopg://`.
- `core/security.py`: `bcrypt` password hashing and `PyJWT` token creation/verification.
- `core/time_utils.py`: `utc_now()` and `ensure_utc()` so naive SQLite datetimes and aware Postgres datetimes behave identically.
- `models/`: `user.py`, `rfq.py`, `bid.py`, `activity.py`, `enums.py`.
- `services/rfq_service.py`: `derive_auction_status()`, `create_rfq()`, `list_rfqs()`, `get_rfq_detail()`.
- `services/ranking_service.py`: `compute_leaderboard_from_bids()` and `compare_leaderboards()`.
- `services/extension_service.py`: `evaluate_extension()` — pure business logic function for all 3 trigger rules and forced-close capping.
- `services/bid_service.py`: Transactional `submit_bid()` combining row locking, validation, ranking, extension evaluation, and activity logging.
- `api/deps.py`: `get_current_user`, `require_buyer`, `require_supplier`.
- `migrations/versions/0001_initial_schema.py`: Full schema with FK, unique, check constraints, and indexes.

### Frontend (`frontend/src/`)

- `services/api.js`: Central Axios client + `extractApiError()` helper.
- `context/AuthContext.jsx`: Session restore, login, register, logout.
- `hooks/useCountdown.js`: Computes countdown using backend `server_time` offset.
- `pages/CreateRFQPage.jsx`: Multi-section RFQ form with trigger explanations and UTC conversion.
- `pages/AuctionListingPage.jsx`: Search, status filter, and sort controls.
- `pages/AuctionDetailsPage.jsx`: Live countdown, trigger-window warning banner, leaderboard tab, all-bids tab, activity log, 8s polling.
- `pages/SubmitBidPage.jsx`: Live total preview, confirmation modal, immediate rank/extension feedback banner.

---

## 5. Core Logic Walkthrough

### A. Total Bid Calculation

Calculated on the **backend** using Python `Decimal` (never trusting a client-supplied total):

```python
total_bid = (freight_charges + origin_charges + destination_charges).quantize(Decimal("0.01"))
```

The frontend mirrors the sum purely for live preview before confirmation.

### B. Supplier Ranking & Tie-Breaker

1. Group all accepted bids for the RFQ by `supplier_id`.
2. Pick each supplier's best accepted bid using `(total_bid_amount, submitted_at, id)` ascending.
3. Sort suppliers by the same tuple and assign `L1`, `L2`, `L3`, ...
4. Equal bid amounts break ties in favor of the **earlier** submission.

### C. Detecting Rank Change vs L1 Change

- `before_ranks = {supplier_id: rank_position}` before inserting the new bid.
- `after_ranks = {supplier_id: rank_position}` after inserting the new bid.
- `any_rank_changed = before_ranks != after_ranks`.
- `l1_changed = previous_l1_supplier_id != new_l1_supplier_id`.
- Example: If Supplier A is L1 (`10,000`), Supplier B is L2 (`12,000`), and Supplier C drops from L3 (`13,000`) to `11,000`, then `C` moves to L2 and `B` moves to L3 → `any_rank_changed = True`, `l1_changed = False`. Under the **L1 Rank Change** rule, the auction does **not** extend.

### D. British Auction Extension Rules

Inside `evaluate_extension()` (`backend/app/services/extension_service.py`):

1. Compute trigger window against the **current** close time (including prior extensions):
   `window_start = current_close - timedelta(minutes=trigger_window_minutes)`
   `in_trigger_window = window_start <= submitted_at < current_close`
2. Check whether the configured trigger rule qualifies (`bid_received`, `any_rank_change`, or `l1_rank_change`).
3. Compute new close time:
   `new_close_time = min(current_close + extension_duration, forced_close)`
4. Only extend and write an `auction_extended` log event if `new_close_time > current_close`. If already at `forced_close`, log `auction_force_close_reached` instead of a misleading extension.

### E. Auction Status Derivation (`Closed` vs `Force Closed`)

- `now < bid_start_at` → `Scheduled`
- `current_bid_close_at >= forced_bid_close_at and now >= forced_bid_close_at` → `Force Closed`
- `now >= current_bid_close_at` → `Closed`
- Otherwise → `Active`

Notice why this matters: if an auction closes naturally at 6:00 PM with a 6:30 PM forced close, it stays `Closed` even at 7:00 PM — it was never extended to the forced limit.

---

## 6. Important Edge Cases Handled

- **Concurrent bids near the deadline**: Serialized via `SELECT ... FOR UPDATE` on PostgreSQL inside `submit_bid`.
- **Client clock skew**: Frontend countdown adjusts by `server_time - Date.now()`, and backend rejects late bids using UTC server time regardless of what the browser shows.
- **No browser open at close time**: Status is derived on demand from stored UTC timestamps — zero dependency on background jobs.
- **Floating-point precision errors**: Prevented with `Decimal` in Python and `Numeric(14, 2)` in PostgreSQL.
- **Supplier trying to re-bid the same or higher price**: Rejected with HTTP `400` and a clear error message.
- **Role escalation**: Suppliers get `403` on `POST /api/rfqs`; buyers get `403` on `POST /api/rfqs/{id}/bids`.

---

## 7. Likely Interview Questions & Concise Answers

**Q: Why separate `extension_service.py` from the FastAPI route?**
A: Keeping it as a pure function with zero DB writes or HTTP dependencies makes it trivial to unit-test every edge case (outside window, L2/L3 swap under L1 rule, repeated extensions, forced close cap) and keeps route handlers focused on HTTP concerns.

**Q: What happens if two suppliers submit bids at the exact same millisecond inside the trigger window?**
A: On PostgreSQL, `submit_bid` runs `SELECT ... FROM rfqs WHERE id = :id FOR UPDATE` inside a transaction. The second request waits until the first commits, then reads the updated `current_bid_close_at`, updated leaderboard, and updated extension count—so neither bid can overwrite the other's extension or misread L1.

**Q: Why store `bids` as separate immutable rows instead of updating one row per supplier?**
A: Procurement requires an auditable history of every accepted quote. Storing each submission separately preserves the exact price trajectory, timestamps, and foreign-key link from `auction_activities.bid_id`, while the leaderboard simply computes each supplier's best row on read.

**Q: Why didn't you use WebSockets?**
A: Reverse freight auctions operate on minute-scale windows, so lightweight REST polling (8 seconds) delivers a responsive live experience with far lower operational complexity, simpler auth, and easier horizontal scaling.

**Q: How did you handle timezones?**
A: All timestamps are converted to UTC ISO strings on the client (`new Date(localValue).toISOString()`), normalized and stored as `TIMESTAMPTZ` in UTC on the backend, and formatted back into the user's local timezone using `Intl.DateTimeFormat` on display.

**Q: What would you add next if this went to production?**
A: Supplier invitations per RFQ, refresh tokens/logout revocation, automated PostgreSQL integration tests in CI (testing real `FOR UPDATE` concurrency with threads), CSV/PDF award exports, and email/webhook notifications when a supplier loses L1.
