# CloudWise — Technical Architecture

See the visual diagram at [`docs/architecture-diagram.svg`](./architecture-diagram.svg).

## Layered Architecture

| Layer | Technology | Target Cloud Free Tier | Service Model | Why |
| --- | --- | --- | --- | --- |
| Frontend (UI) | React 18, Vite, Tailwind CSS, Recharts, jsPDF | Vercel Hobby / Netlify Free | PaaS / Static Hosting | Instant global CDN, HTTPS, zero server management, scales to zero |
| Backend (API) | Node.js, Express 4 | Render Free / Vercel Functions | PaaS | Stateless REST API, automatic deploys from GitHub, env-var secret handling |
| Database | PostgreSQL (`pg`) / Local SQLite fallback (`sql.js`) | Neon Postgres Free / Supabase Free | DBaaS (PaaS/SaaS) | Managed Postgres persistence with zero card, prevents data loss on restart |
| Optional AI Helper | Hugging Face Inference API + Local NLP Fallback | Hugging Face Free Tier | SaaS | Card-free plain-English workload parsing; works offline via local extractor |
| Config & Engine | Single JS config (`backend/src/config/cloudParams.js`) | Bundled with Backend | Application Module | All parameters and ABES Cloud rate card values live in one place |

## Statelessness Guarantee

- The Express API stores **zero** scenario data in memory or on local container disk in production.
- When `DATABASE_URL` is configured (Neon/Supabase), every saved scenario is stored immediately in PostgreSQL.
- For local zero-config development (when `DATABASE_URL` is omitted), `sql.js` persists locally to `database/cloudwise.local.sqlite`.

## Color Theme Specification

- Primary Purple: `#6D28D9` (navigation, buttons, headings, chart primary series)
- Secondary Red: `#DC2626` (alerts, SLA breaches, selected states, break-even marker)
- Background Yellowish White: `#FFFDF0` (main page canvas)
- Light Purple: `#F3E8FF` (badges, secondary containers, table headers)
- Text Color: `#241B35` (high-contrast body text)
