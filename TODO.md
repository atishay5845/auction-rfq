# Project TODO

## Completed
- [x] Inspect existing Git repository and local runtime environment (Python 3.14, Node 22)
- [x] Initialize full-stack directory structure, `.gitignore`, and `.env.example` templates

## Pending
- [ ] Configure FastAPI app, SQLAlchemy engine, models, and Alembic migrations
- [ ] Implement JWT authentication, bcrypt hashing, and buyer/supplier role guards
- [ ] Implement RFQ creation, validation, and British Auction configuration APIs
- [ ] Implement bid submission, total calculation, supplier ranking, and history APIs
- [ ] Implement all three British Auction extension triggers, forced close capping, concurrency locking, and activity logging
- [ ] Write and run automated backend tests for extension triggers, ranking, forced close, and API flows
- [ ] Build React (Vite + JS) layout, auth context, Axios client, and login/registration pages
- [ ] Build buyer dashboard, supplier dashboard, create RFQ, auction listing, auction details, and quote submission pages
- [ ] Verify end-to-end integration and production frontend build
- [ ] Run Alembic migration against a live Neon PostgreSQL instance (requires user `DATABASE_URL` in `backend/.env`)
- [ ] Complete `README.md`, `docs/HLD.md`, `docs/DATABASE_SCHEMA.md`, and `INTERVIEW_GUIDE.md`

## Optional Improvements
- [ ] Supplier invitation / approval workflow per RFQ
- [ ] Export leaderboard and bid history as CSV or PDF
- [ ] Email or in-app notifications on L1 rank loss or auction extension
- [ ] Refresh token rotation and logout revocation list
- [ ] Audit report view with buyer-side award selection

## Known Limitations
- Auction status transitions are derived from UTC timestamps on read/write rather than via a background scheduler worker (ensures accuracy even with no active browser).
- Live Neon PostgreSQL migration execution requires configuring a real Neon `DATABASE_URL` in `backend/.env`.
- Local automated backend tests run against SQLite (with Postgres row-level locking `SELECT ... FOR UPDATE` enabled automatically on PostgreSQL).
