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

## 2. Deploy the Backend API (Render Free)

1. Push the `CloudWise` folder to a public GitHub repository.
2. In Render, click **New -> Web Service** and connect your repository.
3. Configure:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
4. Set environment variables (never commit these to Git):
   - `NODE_ENV=production`
   - `DATABASE_URL=<your-neon-or-supabase-url>`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `ROLL_NO=2500321540062`
   - `PROBLEM_NUMBER=2`
   - `GIT_COMMIT=<short-commit-hash>`
   - `HF_API_TOKEN=` (optional free Hugging Face token)
5. Verify health endpoint: `GET https://<your-backend>.onrender.com/health`

## 3. Deploy the Frontend (Vercel Hobby Free)

1. In Vercel, import your public GitHub repository.
2. Configure:
   - Root Directory: `frontend`
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-backend>.onrender.com`
4. Add SPA rewrite (`vercel.json` in `frontend/` if deploying standalone on Vercel):
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
5. Deploy and verify `/`, `/scenarios`, `/compare`, `/how-we-decide`, and `/scenario/college-erp-demo`.
