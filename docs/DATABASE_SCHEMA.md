# Database Schema

The application uses **PostgreSQL (Neon)** managed via **SQLAlchemy ORM** and **Alembic** migrations (`backend/migrations/versions/0001_initial_schema.py`).

All monetary columns use `NUMERIC(14, 2)` (never floating-point), and all timestamp columns use `TIMESTAMP WITH TIME ZONE` stored consistently in UTC.

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ RFQS : "creates (buyer_id)"
    USERS ||--o{ BIDS : "submits (supplier_id)"
    RFQS ||--o{ BIDS : "receives (rfq_id)"
    RFQS ||--o{ AUCTION_ACTIVITIES : "logs (rfq_id)"
    BIDS ||--o{ AUCTION_ACTIVITIES : "references (bid_id, nullable)"

    USERS {
        int id PK
        varchar(120) full_name
        varchar(255) email UK
        varchar(255) password_hash
        varchar(20) role "buyer | supplier"
        varchar(160) company_name "nullable"
        timestamptz created_at
    }

    RFQS {
        int id PK
        varchar(180) rfq_name
        varchar(80) reference_id UK
        int buyer_id FK
        date pickup_service_date
        timestamptz bid_start_at
        timestamptz initial_bid_close_at
        timestamptz current_bid_close_at
        timestamptz forced_bid_close_at
        int trigger_window_minutes
        int extension_duration_minutes
        varchar(40) extension_trigger_type
        varchar(24) status
        int extension_count
        timestamptz created_at
        timestamptz updated_at
    }

    BIDS {
        int id PK
        int rfq_id FK
        int supplier_id FK
        varchar(160) carrier_name
        numeric(14_2) freight_charges
        numeric(14_2) origin_charges
        numeric(14_2) destination_charges
        numeric(14_2) total_bid_amount
        int transit_time_days
        date quote_validity
        timestamptz submitted_at
    }

    AUCTION_ACTIVITIES {
        int id PK
        int rfq_id FK
        int bid_id FK "nullable"
        varchar(40) event_type
        text description
        timestamptz previous_close_time "nullable"
        timestamptz new_close_time "nullable"
        timestamptz created_at
    }
```

---

## Tables & Constraints

### 1. `users`
Stores buyer and supplier accounts.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `INTEGER` | PK, Indexed | Auto-increment user ID |
| `full_name` | `VARCHAR(120)` | NOT NULL | Display name |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL, Indexed | Stored lowercased |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Bcrypt salted hash (never exposed in API responses) |
| `role` | `VARCHAR(20)` | NOT NULL, Indexed | Enum: `BUYER`, `SUPPLIER` |
| `company_name` | `VARCHAR(160)` | NULL | Optional organization name |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `now()` | Account creation timestamp |

### 2. `rfqs`
Stores RFQ metadata, auction schedule, and inline British Auction extension configuration (kept in one table for simplicity).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `INTEGER` | PK, Indexed | Auto-increment RFQ ID |
| `rfq_name` | `VARCHAR(180)` | NOT NULL | Shipment / RFQ title |
| `reference_id` | `VARCHAR(80)` | UNIQUE, NOT NULL, Indexed | Unique business reference (e.g. `RFQ-2026-101`) |
| `buyer_id` | `INTEGER` | FK → `users.id` (`RESTRICT`), NOT NULL, Indexed | Creator of the RFQ |
| `pickup_service_date` | `DATE` | NOT NULL | Target pickup / service date |
| `bid_start_at` | `TIMESTAMPTZ` | NOT NULL, Indexed | Auction open time (UTC) |
| `initial_bid_close_at` | `TIMESTAMPTZ` | NOT NULL | Original scheduled close time (UTC) |
| `current_bid_close_at` | `TIMESTAMPTZ` | NOT NULL, Indexed | Effective close time including extensions (UTC) |
| `forced_bid_close_at` | `TIMESTAMPTZ` | NOT NULL | Hard maximum deadline (UTC) |
| `trigger_window_minutes` | `INTEGER` | NOT NULL, CHECK `> 0` | `X` minutes before `current_bid_close_at` |
| `extension_duration_minutes` | `INTEGER` | NOT NULL, CHECK `> 0` | `Y` minutes added on qualifying event |
| `extension_trigger_type` | `VARCHAR(40)` | NOT NULL | `bid_received`, `any_rank_change`, or `l1_rank_change` |
| `status` | `VARCHAR(24)` | NOT NULL | Snapshot column (`Scheduled`, `Active`, `Closed`, `Force Closed`); live status is always derived from UTC timestamps |
| `extension_count` | `INTEGER` | NOT NULL, DEFAULT `0` | Number of successful extensions applied |
| `created_at` / `updated_at` | `TIMESTAMPTZ` | NOT NULL | Audit timestamps |

**Check Constraints**:
- `ck_rfqs_start_before_close`: `bid_start_at < initial_bid_close_at`
- `ck_rfqs_forced_after_initial`: `forced_bid_close_at > initial_bid_close_at`
- `ck_rfqs_trigger_window_positive`: `trigger_window_minutes > 0`
- `ck_rfqs_extension_duration_positive`: `extension_duration_minutes > 0`

### 3. `bids`
Immutable ledger of all accepted supplier quotations. Updates are never performed on historical rows.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `INTEGER` | PK, Indexed | Auto-increment bid ID |
| `rfq_id` | `INTEGER` | FK → `rfqs.id` (`CASCADE`), NOT NULL, Indexed | Associated auction |
| `supplier_id` | `INTEGER` | FK → `users.id` (`RESTRICT`), NOT NULL, Indexed | Submitting supplier |
| `carrier_name` | `VARCHAR(160)` | NOT NULL | Shipping line / carrier |
| `freight_charges` | `NUMERIC(14,2)` | NOT NULL, CHECK `>= 0` | Freight cost |
| `origin_charges` | `NUMERIC(14,2)` | NOT NULL, CHECK `>= 0` | Origin handling cost |
| `destination_charges` | `NUMERIC(14,2)` | NOT NULL, CHECK `>= 0` | Destination handling cost |
| `total_bid_amount` | `NUMERIC(14,2)` | NOT NULL, CHECK `>= 0` | Calculated on backend: `freight + origin + destination` |
| `transit_time_days` | `INTEGER` | NOT NULL, CHECK `> 0` | Estimated transit duration in days |
| `quote_validity` | `DATE` | NOT NULL | Date until which quote remains valid |
| `submitted_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `now()`, Indexed | Authoritative UTC submission time |

**Composite Indexes**:
- `ix_bids_rfq_total` (`rfq_id`, `total_bid_amount`) — accelerates price-sorted bid history and lowest-bid queries.
- `ix_bids_rfq_supplier` (`rfq_id`, `supplier_id`) — accelerates supplier previous-best validation.

### 4. `auction_activities`
Chronological audit log of auction lifecycle events, bids, rank changes, and time extensions.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `INTEGER` | PK, Indexed | Auto-increment event ID |
| `rfq_id` | `INTEGER` | FK → `rfqs.id` (`CASCADE`), NOT NULL, Indexed | Associated auction |
| `bid_id` | `INTEGER` | FK → `bids.id` (`SET NULL`), NULL | Related bid (when applicable) |
| `event_type` | `VARCHAR(40)` | NOT NULL | `auction_created`, `bid_submitted`, `rank_changed`, `l1_changed`, `auction_extended`, `auction_force_close_reached` |
| `description` | `TEXT` | NOT NULL | Human-readable event explanation |
| `previous_close_time` | `TIMESTAMPTZ` | NULL | Populated for extension events |
| `new_close_time` | `TIMESTAMPTZ` | NULL | Populated for extension events |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `now()`, Indexed | Event timestamp (UTC) |

**Composite Index**:
- `ix_auction_activities_rfq_created` (`rfq_id`, `created_at`) — speeds up activity feed retrieval.
