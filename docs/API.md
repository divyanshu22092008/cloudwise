# CloudWise — REST API Reference

Base URL (local): `http://localhost:5000`

## 1. `GET /health` (Mandatory)

Returns evaluation health metadata matching the Problem 2 format:

```json
{
  "roll_no": "2500321540062",
  "problem": 2,
  "commit": "local-dev"
}
```

## 2. `GET /api/config`

Returns the single source of truth from `backend/src/config/cloudParams.js`:
- `systemParameters` (`targetUtilisation: 0.7`, `minInstances: 1`, `scaleUpDelayHours: 1`)
- `rateCard` (all ABES Cloud prices)
- `templates` (College ERP, Food Delivery, E-Commerce Flash Sale, Startup SaaS MVP, Shared Research Lab)
- `rules` (all Service Model and Deployment Model decision rules)

## 3. `POST /api/estimate`

Computes recommendation, 30-day monthly costs (compute, storage, transfer separated), 24-hour elasticity simulation with SLA breaches, optimal mixed plan, and 36-month on-premise break-even series.

### Sample Request Body

```json
{
  "name": "Campus Food Delivery App",
  "users": 600,
  "storageGb": 80,
  "dataOutGb": 450,
  "osControl": false,
  "dataOnCampus": false,
  "communityShared": false,
  "vmSize": "medium",
  "trafficCurve": [35,20,15,12,12,20,40,75,95,110,160,320,490,440,220,140,170,260,410,560,520,360,180,80]
}
```

### Example curl

```bash
curl -X POST http://localhost:5000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{"users":600,"storageGb":80,"dataOutGb":450,"osControl":false,"dataOnCampus":false,"vmSize":"medium","trafficCurve":[35,20,15,12,12,20,40,75,95,110,160,320,490,440,220,140,170,260,410,560,520,360,180,80]}'
```

### Response Fields
- `recommendation`: `serviceModel`, `serviceRuleId`, `serviceReason`, `deploymentModel`, `deploymentRuleId`, `deploymentReason`
- `costComparison`: array of 6 models (`on-demand-iaas`, `reserved-iaas`, `mixed-plan`, `paas`, `saas`, `on-premise`)
- `lowestCostOption`: `{ id, name, totalMonthlyCost }`
- `mixedPlan`: optimal integer reserved/on-demand split + all candidate rows
- `elasticity`: `selected`, `paas`, and `byOption` (`small`, `medium`, `large`, `paas`) including `slaBreaches`
- `breakEven`: `series` (months 0 to 36) and exact intersection months

## 4. Saved Scenarios Endpoints

- `GET /api/scenarios` — List all saved scenarios
- `POST /api/scenarios` — Validate, estimate, persist, and return saved scenario with `shareUrl` (`/scenario/{id}`)
- `GET /api/scenarios/:id` — Retrieve full saved scenario snapshot
- `DELETE /api/scenarios/:id` — Delete a saved scenario
- `GET /api/scenarios/compare?a={id1}&b={id2}` — Side-by-side comparison payload

## 5. `POST /api/ai-parse` (Optional AI Bonus)

Parses plain-English workload text into structured form fields using Hugging Face free Inference API if `HF_API_TOKEN` is set, or the built-in deterministic parser otherwise.

```json
{ "description": "Food delivery app for 800 users, peak 500 req/s, 100 GB storage, 500 GB transfer" }
```
