-- CloudWise Sample Scenarios Seed Reference (PostgreSQL)
-- Note: The backend automatically seeds these 3 starter scenarios on first boot
-- when the database is empty. You can also inspect or run this file manually.

-- 1. ABES College ERP (Daytime academic peak, on-campus data compliance)
--    users: 1200, storage: 250 GB, dataOut: 300 GB, osControl: false, dataOnCampus: true
-- 2. Campus Food Delivery (Sharp lunch & dinner spikes, public elastic PaaS)
--    users: 600, storage: 80 GB, dataOut: 450 GB, osControl: false, dataOnCampus: false
-- 3. Incubation SaaS MVP (Low initial traffic, compact team, SaaS candidate)
--    users: 120, storage: 40 GB, dataOut: 90 GB, osControl: false, dataOnCampus: false

-- Example manual insert (snapshot JSON is normally computed by POST /api/scenarios):
-- DELETE FROM scenarios WHERE id IN ('college-erp-demo', 'food-app-demo', 'saas-mvp-demo');
