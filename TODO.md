# Project TODO

## Completed
- [x] Inspect existing Git repository and local runtime environment (Python 3.14.7, Node 22.20.0)
- [x] Initialize full-stack directory structure, `.gitignore`, and `.env.example` templates
- [x] Configure FastAPI app, SQLAlchemy 2 models, and Alembic initial migration (`0001_initial_schema.py`)
- [x] Verify Alembic `upgrade head` → `downgrade base` → `upgrade head` locally (SQLite)
- [x] Implement JWT authentication, bcrypt hashing, and backend buyer/supplier role guards
- [x] Implement RFQ creation, validation rules, search/filter/sort listing, and UTC status derivation
- [x] Implement bid submission, exact Decimal total calculation, immutable bid history, and leaderboard ranking with earliest-bid tie-breaker
- [x] Implement all three British Auction extension triggers, current-close monitoring window, forced-close capping, PostgreSQL row-level locking (`SELECT ... FOR UPDATE`), and DB-backed activity logging
- [x] Add and pass 10 automated backend tests covering auth, role protection, all extension triggers, forced close limits, own-previous-best rule, and tie-breaking
- [x] Verify optional demo seed script (`python -m app.db.seed`) runs cleanly
- [x] Build React (Vite + JavaScript) design system, layout, Axios API client, AuthContext, and login/registration pages
- [x] Implement Buyer Dashboard, Supplier Dashboard, Create RFQ, Auction Listing, Auction Details (with server-synced countdown & 8s polling), and Quote Submission (with live total preview & confirmation modal)
- [x] Verify frontend production build (`npm run build`) succeeds with zero errors
- [x] Write `docs/HLD.md`, `docs/DATABASE_SCHEMA.md`, `README.md`, and `INTERVIEW_GUIDE.md`
- [x] Create periodic conventional Git commits for each completed milestone

## Pending
- [ ] Configure real Neon PostgreSQL `DATABASE_URL` and strong `SECRET_KEY` in `backend/.env`
- [ ] Execute `alembic upgrade head` against live Neon PostgreSQL database
- [ ] Run end-to-end manual browser verification against live FastAPI + Neon PostgreSQL (full login → RFQ creation → multi-supplier bidding → live extension → closed/force-closed flows)
- [ ] Optionally run `python -m app.db.seed` on the live Neon database for demo accounts

## Optional Improvements
- [ ] Supplier invitation / approval workflow per RFQ
- [ ] Multi-threaded PostgreSQL concurrency test verifying `SELECT ... FOR UPDATE` under parallel bid submissions
- [ ] Export leaderboard and bid history as CSV or PDF
- [ ] Email or in-app notifications on L1 rank loss or auction extension
- [ ] Refresh token rotation and server-side token revocation list
- [ ] Buyer-side formal award selection after auction closes

## Known Limitations
- Live Neon PostgreSQL migration execution and live browser verification were not run here because no Neon `DATABASE_URL` credentials exist in this workspace.
- Automated backend tests run against an isolated SQLite database (with `SELECT ... FOR UPDATE` row-level locking activated automatically when connected to PostgreSQL).
- Auction status transitions are derived from UTC timestamps on read/write rather than via a background worker; this guarantees accurate expiry even when no browser is open without adding scheduler infrastructure.
- Backend test suite shows one upstream deprecation warning from `starlette.testclient` regarding `httpx` vs `httpx2`; all 10 tests pass.
