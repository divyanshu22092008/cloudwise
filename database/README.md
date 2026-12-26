# CloudWise Database Setup

CloudWise supports two database modes with zero code changes:

1. **PostgreSQL (Production — Recommended Free Tier)**
   - Approved free providers: **Neon Postgres Free** (1 GB, no card) or **Supabase Free** (500 MB, no card).
   - Set `DATABASE_URL` in your hosting environment variables or local `.env`.
   - The backend automatically executes `CREATE TABLE IF NOT EXISTS scenarios (...)` on startup using the schema in `schema.sql`.
   - You can also run `schema.sql` directly in the Neon SQL Editor or Supabase SQL Editor.

2. **Local SQLite (Zero-Config Development)**
   - Leave `DATABASE_URL` blank in `.env`.
   - The backend uses `sql.js` (pure JavaScript/WebAssembly SQLite, no C++ build tools needed) and persists records to `database/cloudwise.local.sqlite`.
   - On first start, the database is automatically initialized with 3 starter scenarios:
     - `college-erp-demo` (College ERP)
     - `food-app-demo` (Food Delivery App)
     - `saas-mvp-demo` (Incubation SaaS MVP)

## Files in This Folder

- `schema.sql` — PostgreSQL DDL schema with constraints and indexes.
- `schema.sqlite.sql` — Equivalent SQLite DDL schema.
- `seed.sql` — Reference documentation for the automatic starter scenarios.
