# CloudWise — Zero-Cost Deployment Guide

This guide deploys CloudWise using approved **free-tier** cloud services with **no credit card required**.

## 1. Provision a Free PostgreSQL Database (Neon or Supabase)

### Option A: Neon Free (Recommended)
1. Sign up at Neon with your college email (no card required).
2. Create a new project (`cloudwise-db`).
3. Copy the PostgreSQL connection string (`DATABASE_URL`).
4. (Optional) Open the Neon SQL Editor and run `database/schema.sql`. The backend also creates the table and starter scenarios automatically on startup.

### Option B: Supabase Free
1. Create a free Supabase project.
2. Copy the PostgreSQL connection string from Project Settings -> Database.
3. Set `DATABASE_URL` in your backend host environment variables.

## 2. Deploy Frontend and Backend Together on Vercel

The root `vercel.json` defines two Vercel Services: `backend` (Express) and `frontend` (Vite).
The backend receives `/api/*` and `/health`; the frontend receives all other paths.
The frontend uses same-origin API URLs in production, so do not set `VITE_API_BASE_URL` in Vercel.

1. Import the GitHub repository in Vercel and keep the project Root Directory at the repository root.
2. Enable the Vercel Services framework/feature if Vercel prompts for it.
3. Add these project environment variables in Vercel (never commit production secrets):
   - `DATABASE_URL=<your-neon-or-supabase-url>` (required for persistent scenarios; without it Vercel uses temporary in-memory storage)
   - `ROLL_NO=2500321540062`
   - `PROBLEM_NUMBER=2`
   - `NODE_ENV=production`
   - `HF_API_TOKEN=` (optional free Hugging Face token)
4. Deploy, then verify `/`, `/scenarios`, `/compare`, `/how-we-decide`,
   `/scenario/college-erp-demo`, `/api/config`, and `/health`.

There are no service bindings: browser requests use the public same-origin `/api/*`
rewrite, and the backend does not call another Vercel service. The database is external.
