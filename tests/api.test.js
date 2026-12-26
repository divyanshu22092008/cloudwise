const test = require('node:test');
const assert = require('node:assert/strict');

process.env.USE_MEMORY_DB = 'true';

const { createDatabase } = require('../backend/src/db');
const { createApp } = require('../backend/src/app');

let db;
let server;
let baseUrl;

test.before(async () => {
  db = await createDatabase();
  const app = createApp(db);
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) {
    await db.close();
  }
});

test('GET /health returns mandatory Problem 2 JSON contract', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(typeof body.roll_no, 'string');
  assert.equal(body.problem, 2);
  assert.equal(typeof body.commit, 'string');
});

test('GET /api/config returns system parameters, rate card, templates, and rules', async () => {
  const res = await fetch(`${baseUrl}/api/config`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.systemParameters.targetUtilisation, 0.7);
  assert.ok(Array.isArray(body.templates) && body.templates.length >= 4);
  assert.ok(body.rules.serviceRules.length >= 5);
  assert.ok(body.rules.deploymentRules.length >= 4);
});

test('POST /api/estimate returns full cost breakdown and rejects invalid requests', async () => {
  const badRes = await fetch(`${baseUrl}/api/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ users: -10, trafficCurve: [1, 2] }),
  });
  assert.equal(badRes.status, 400);
  const badBody = await badRes.json();
  assert.ok(badBody.fields.users);
  assert.ok(badBody.fields.trafficCurve);

  const okRes = await fetch(`${baseUrl}/api/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'API Test App',
      users: 300,
      storageGb: 100,
      dataOutGb: 200,
      osControl: false,
      dataOnCampus: false,
      vmSize: 'medium',
      trafficCurve: Array(24).fill(100),
    }),
  });
  assert.equal(okRes.status, 200);
  const body = await okRes.json();
  assert.equal(body.costComparison.length, 6);
  assert.ok(body.recommendation.serviceModel);
  assert.ok(body.recommendation.deploymentModel);
  assert.ok(body.elasticity.selected.hourly.length === 24);
  assert.ok(body.mixedPlan);
  assert.ok(body.breakEven.series.length === 37);
});

test('Scenario CRUD and side-by-side compare work end to end', async () => {
  // List includes seeded starter scenarios
  const listRes = await fetch(`${baseUrl}/api/scenarios`);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.ok(listBody.count >= 3);

  // Create new scenario
  const createRes = await fetch(`${baseUrl}/api/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Integration Test Scenario',
      users: 450,
      storageGb: 120,
      dataOutGb: 250,
      osControl: true,
      dataOnCampus: false,
      vmSize: 'large',
      trafficCurve: Array(24).fill(180),
    }),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.ok(created.id);
  assert.equal(created.shareUrl, `/scenario/${created.id}`);
  assert.equal(created.recommendedService, 'IaaS');

  // Retrieve shareable scenario by ID
  const getRes = await fetch(`${baseUrl}/api/scenarios/${created.id}`);
  assert.equal(getRes.status, 200);
  const fetched = await getRes.json();
  assert.equal(fetched.name, 'Integration Test Scenario');

  // Compare with seeded scenario
  const compareRes = await fetch(
    `${baseUrl}/api/scenarios/compare?a=${created.id}&b=college-erp-demo`
  );
  assert.equal(compareRes.status, 200);
  const cmp = await compareRes.json();
  assert.equal(cmp.costComparison.length, 6);
  assert.equal(cmp.scenarioA.id, created.id);
  assert.equal(cmp.scenarioB.id, 'college-erp-demo');

  // Delete created scenario
  const delRes = await fetch(`${baseUrl}/api/scenarios/${created.id}`, {
    method: 'DELETE',
  });
  assert.equal(delRes.status, 200);

  // Verify deleted scenario returns 404
  const missingRes = await fetch(`${baseUrl}/api/scenarios/${created.id}`);
  assert.equal(missingRes.status, 404);
});

test('POST /api/ai-parse auto-fills workload from plain English', async () => {
  const res = await fetch(`${baseUrl}/api/ai-parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      description: 'Food delivery app for 900 users with 150 GB storage and peak 480 req/s',
    }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.workload.users, 900);
  assert.equal(body.workload.storageGb, 150);
  assert.equal(body.workload.trafficCurve.length, 24);
});
