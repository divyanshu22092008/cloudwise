# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise — Cloud Service-Model, Deployment, Elasticity, and Cost Advisor
- **Author Name:** Divyanshu Maurya
- **University Roll Number:** 2500321540062
- **Problem Chosen:** Problem 2 — CloudWise (Cloud Hackathon 2026, ABES Engineering College)
- **Summary:** Web app recommending cloud models, comparing simulated costs, and simulating 24-hour elastic scaling.

All costs are simulated using the fictional ABES Cloud rate card. Nothing is really charged.

## 2. System Parameters

Every system parameter and ABES Cloud rate card value is stored in a single configuration file:

`backend/src/config/cloudParams.js`

| Parameter | Value | Description |
| --- | --- | --- |
| Target utilisation | 70% (`0.7`) | Effective capacity factor per instance |
| Minimum instances | 1 | Minimum active instances during every hour |
| Scale-up delay | 1 hour | New instances serve traffic starting the next hour |
| Billing month | 30 days (720 hours) | Used for monthly compute and reserved billing |
| On-premise amortization | 36 months | Hardware upfront cost spread over 36 months |

Core sizing formula:

`instances_needed(h) = max(1, ceiling(req_per_sec(h) / (instance_capacity * 0.70)))`

## 3. Technical Architecture

Architecture diagram: [`docs/architecture-diagram.svg`](docs/architecture-diagram.svg)

| Layer | Where It Runs | Service Model | Why |
| --- | --- | --- | --- |
| Frontend (React + Vite + Tailwind + Recharts + jsPDF) | Vercel frontend service | PaaS / Static Hosting | Global CDN, automatic HTTPS, zero server management |
| Backend REST API (Node.js + Express) | Vercel backend service | PaaS / Functions | Same-deployment API routed through `/api/*` |
| Database (PostgreSQL / local SQLite fallback) | Neon Postgres Free or Supabase Free | DBaaS (PaaS) | Persistent cloud storage surviving restarts and redeploys |
| Optional AI Parser (Plain-English form auto-fill) | Hugging Face Inference API (free) with local fallback | SaaS | Card-free natural language parsing without mandatory keys |
| Object Storage | Not needed | N/A | All charts and PDF reports are generated dynamically |

## 4. Proof of Zero Cost

- **GitHub (Public Repo):** Free plan — no card required.
- **Vercel (Frontend and Backend Services):** Deploys both services in one project; confirm current plan limits and billing terms in your Vercel account.
- **Neon Postgres Free / Supabase Free (Database):** Free plan — no card required.
- **Hugging Face Free Inference API (Optional AI Bonus):** Free tier with zero-cost deterministic local fallback.

No credit or debit card was entered, and no paid or pay-as-you-go plan was started.

## 5. Scaling to 800 Users

If all 800 students open CloudWise simultaneously:

- **What holds up first:** Static frontend assets served from Vercel's CDN handle high concurrency effortlessly.
- **What fails first:** On a single free-tier backend instance, cold-start latency (on Render free sleep) or CPU contention during simultaneous PDF/estimate bursts and the database connection pool (Neon free serverless wake-up or max connections) would bottleneck first.
- **How elasticity fixes it:**
  - Move `POST /api/estimate` to serverless functions or auto-scaling containers that scale horizontally behind a load balancer.
  - Use connection pooling (e.g., PgBouncer / Neon pooled endpoint) so 800 concurrent requests share reusable PostgreSQL connections.
  - Cache `GET /api/config` at the CDN edge since rate card parameters rarely change.
  - Keep the backend completely stateless so multiple replicas can run simultaneously with zero session loss.

## 6. Setup and API

### Local Setup

```bash
cd CloudWise
npm run install:all
cp .env.example .env
npm run dev
```

- Frontend runs at `http://localhost:5173`
- Backend runs at `http://localhost:5000`
- Health check runs at `http://localhost:5000/health`
- Database uses local zero-config SQLite (`database/cloudwise.local.sqlite`) when `DATABASE_URL` is blank in local development. On Vercel, it uses ephemeral in-memory SQLite without `DATABASE_URL`; configure PostgreSQL to persist saved scenarios.

### Run Automated Tests

```bash
npm test
```

### Build for Production

```bash
npm run build
npm start
```

### Environment Variables (`.env.example`)

Variable names only (no real secrets in repository):

- `PORT`
- `NODE_ENV`
- `CORS_ORIGIN`
- `ROLL_NO`
- `PROBLEM_NUMBER`
- `GIT_COMMIT`
- `DATABASE_URL`
- `HF_API_TOKEN`
- `HF_MODEL_ID`
- `VITE_API_BASE_URL` (optional local development override; production uses same-origin routes)

### REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Mandatory health response: `{ "roll_no", "problem": 2, "commit" }` |
| `GET` | `/api/config` | Returns system parameters, ABES Cloud rate card, templates, and rules |
| `POST` | `/api/estimate` | Returns recommendation, 30-day cost breakdown, elasticity simulation, mixed plan, and break-even data |
| `GET` | `/api/scenarios` | Lists all saved scenarios |
| `POST` | `/api/scenarios` | Validates, estimates, saves a scenario, and returns shareable `/scenario/{id}` URL |
| `GET` | `/api/scenarios/:id` | Retrieves one saved scenario |
| `DELETE` | `/api/scenarios/:id` | Deletes a saved scenario |
| `GET` | `/api/scenarios/compare?a={id1}&b={id2}` | Compares two saved scenarios side by side |
| `POST` | `/api/ai-parse` | Parses plain-English workload descriptions into structured form fields |

Full request/response documentation is in [`docs/API.md`](docs/API.md). Deployment instructions are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## 7. Important Links

- **Live Deployment:** [CloudWise — Cloud Service-Model and Cost Advisor](https://cloudwise-umber-three.vercel.app/)
- **Health Check:** [https://cloudwise-umber-three.vercel.app/health](https://cloudwise-umber-three.vercel.app/health)
- **GitHub Repository:** [divyanshu22092008/cloudwise](https://github.com/divyanshu22092008/cloudwise)
- **Demo Video:** [Watch the CloudWise demo](https://drive.google.com/file/d/1LS6OMI5tf7YflUO_yFQCfw-er-URe7yW/view?usp=sharing)

## 8. Declaration

This project is my own individual work completed for Cloud Hackathon 2026 (Problem 2: CloudWise), and I can explain every file and formula in the codebase. AI coding tools were used to accelerate boilerplate generation, architecture documentation, and testing; all logic, rate card values, UI theme, and deployment configurations have been reviewed and verified.
