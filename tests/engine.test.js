const test = require('node:test');
const assert = require('node:assert/strict');

const { SYSTEM_PARAMETERS, RATE_CARD } = require('../backend/src/config/cloudParams');
const {
  calculateInstancesNeeded,
  simulateElasticity,
  calculateOptimalMixedPlan,
  estimateWorkload,
} = require('../backend/src/engine/calculator');
const { recommend } = require('../backend/src/engine/recommender');
const { validateWorkloadInput } = require('../backend/src/engine/validator');
const { deterministicParse } = require('../backend/src/engine/nlParser');
const { createDatabase } = require('../backend/src/db');

test('System parameters match Problem 2 Page 1 specification exactly', () => {
  assert.equal(SYSTEM_PARAMETERS.targetUtilisation, 0.7);
  assert.equal(SYSTEM_PARAMETERS.minInstances, 1);
  assert.equal(SYSTEM_PARAMETERS.scaleUpDelayHours, 1);
  assert.equal(SYSTEM_PARAMETERS.hoursInMonth, 720);
  assert.equal(RATE_CARD.iaasVms.small.hourlyRate, 4);
  assert.equal(RATE_CARD.iaasVms.small.capacityRps, 100);
  assert.equal(RATE_CARD.iaasVms.medium.hourlyRate, 8);
  assert.equal(RATE_CARD.iaasVms.medium.capacityRps, 200);
  assert.equal(RATE_CARD.iaasVms.large.hourlyRate, 16);
  assert.equal(RATE_CARD.iaasVms.large.capacityRps, 400);
  assert.equal(RATE_CARD.reservedIaaS.discountRate, 0.4);
  assert.equal(RATE_CARD.reservedIaaS.billingHours, 720);
  assert.equal(RATE_CARD.paas.hourlyRate, 6);
  assert.equal(RATE_CARD.paas.capacityRps, 150);
  assert.equal(RATE_CARD.saas.monthlyPerUser, 150);
  assert.equal(RATE_CARD.onPremise.upfrontPerServer, 240000);
  assert.equal(RATE_CARD.onPremise.amortizationMonths, 36);
  assert.equal(RATE_CARD.onPremise.monthlyPowerAndUpkeepPerServer, 3000);
  assert.equal(RATE_CARD.storage.monthlyPerGb, 2);
  assert.equal(RATE_CARD.dataTransferOut.perGb, 5);
});

test('calculateInstancesNeeded follows ceiling(rps / (capacity * 0.70)) with minimum 1', () => {
  // Small VM capacity 100 => effective 70 req/s
  assert.equal(calculateInstancesNeeded(0, 100), 1);
  assert.equal(calculateInstancesNeeded(70, 100), 1);
  assert.equal(calculateInstancesNeeded(71, 100), 2);
  // Medium VM capacity 200 => effective 140 req/s
  assert.equal(calculateInstancesNeeded(280, 200), 2);
  assert.equal(calculateInstancesNeeded(281, 200), 3);
  // PaaS capacity 150 => effective 105 req/s
  assert.equal(calculateInstancesNeeded(210, 150), 2);
  assert.equal(calculateInstancesNeeded(211, 150), 3);
});

test('simulateElasticity detects SLA breach hours caused by 1-hour scale-up delay', () => {
  const curve = Array(24).fill(50);
  curve[10] = 350; // Jump requires 3 Medium VMs (350 / 140 = 2.5 -> 3), active from h=9 is 1
  curve[11] = 350; // Now the 2 booting VMs are ready, so active = 3 (no breach)

  const sim = simulateElasticity(curve, RATE_CARD.iaasVms.medium);
  assert.equal(sim.peakInstances, 3);
  assert.equal(sim.slaBreachCount, 1);
  assert.equal(sim.slaBreaches[0].hour, 10);
  assert.equal(sim.slaBreaches[0].activeInstances, 1);
  assert.equal(sim.slaBreaches[0].neededInstances, 3);
  assert.equal(sim.slaBreaches[0].deficitInstances, 2);
  assert.ok(sim.overProvisioningWastePct > 50);
  assert.ok(sim.moneySavedByScalingMonthly > 0);
});

test('calculateOptimalMixedPlan always finds cost <= pure On-Demand and pure Reserved', () => {
  const curve = [
    40, 40, 40, 40, 40, 40,
    100, 150, 200, 250, 300, 450,
    500, 400, 200, 150, 150, 250,
    380, 490, 420, 280, 120, 60,
  ];
  const mix = calculateOptimalMixedPlan(curve, RATE_CARD.iaasVms.medium, 100, 500);
  const pureOnDemand = mix.candidates[0];
  const pureReserved = mix.candidates[mix.candidates.length - 1];

  assert.ok(mix.computeCost <= pureOnDemand.computeCost);
  assert.ok(mix.computeCost <= pureReserved.computeCost);
  assert.equal(mix.totalMonthlyCost, mix.computeCost + 600);
  assert.equal(pureOnDemand.reservedComputeCost, 0);
  assert.equal(pureReserved.reservedInstances, 4);
  assert.equal(pureReserved.onDemandBurstHoursMonth, 0);
});

test('Recommendation engine covers IaaS, PaaS, SaaS and Public, Private, Hybrid, Community', () => {
  const steadyLow = Array(24).fill(20);
  const saasRec = recommend({
    users: 80,
    storageGb: 40,
    dataOutGb: 80,
    osControl: false,
    dataOnCampus: false,
    communityShared: false,
    trafficCurve: steadyLow,
  });
  assert.equal(saasRec.serviceModel, 'SaaS');
  assert.equal(saasRec.deploymentModel, 'Public');

  const iaasPrivate = recommend({
    users: 500,
    storageGb: 100,
    dataOutGb: 100,
    osControl: true,
    dataOnCampus: true,
    communityShared: false,
    trafficCurve: Array(24).fill(100),
  });
  assert.equal(iaasPrivate.serviceModel, 'IaaS');
  assert.equal(iaasPrivate.deploymentModel, 'Private');

  const spikyCampus = Array(24).fill(30);
  spikyCampus[12] = 450;
  const hybridRec = recommend({
    users: 1000,
    storageGb: 200,
    dataOutGb: 300,
    osControl: false,
    dataOnCampus: true,
    communityShared: false,
    trafficCurve: spikyCampus,
  });
  assert.equal(hybridRec.serviceModel, 'IaaS');
  assert.equal(hybridRec.deploymentModel, 'Hybrid');

  const communityRec = recommend({
    users: 500,
    storageGb: 200,
    dataOutGb: 200,
    osControl: false,
    dataOnCampus: false,
    communityShared: true,
    trafficCurve: Array(24).fill(120),
  });
  assert.equal(communityRec.serviceModel, 'PaaS');
  assert.equal(communityRec.deploymentModel, 'Community');
});

test('estimateWorkload separates compute, storage, and transfer costs accurately', () => {
  const curve = Array(24).fill(100); // 1 Medium VM every hour => 720 * 8 = 5760 compute
  const result = estimateWorkload({
    name: 'Flat Workload',
    users: 100,
    storageGb: 50,  // 50 * 2 = 100
    dataOutGb: 20,  // 20 * 5 = 100
    osControl: false,
    dataOnCampus: false,
    communityShared: false,
    vmSize: 'medium',
    trafficCurve: curve,
  });

  const onDemand = result.costComparison.find((o) => o.id === 'on-demand-iaas');
  const reserved = result.costComparison.find((o) => o.id === 'reserved-iaas');
  const paas = result.costComparison.find((o) => o.id === 'paas');
  const saas = result.costComparison.find((o) => o.id === 'saas');
  const onPrem = result.costComparison.find((o) => o.id === 'on-premise');

  assert.equal(onDemand.computeCost, 5760);
  assert.equal(onDemand.storageCost, 100);
  assert.equal(onDemand.transferCost, 100);
  assert.equal(onDemand.totalMonthlyCost, 5960);

  assert.equal(reserved.computeCost, 3456); // 40% off of 5760
  assert.equal(paas.computeCost, 4320);     // 100 / 105 = 1 inst * 720 * 6
  assert.equal(saas.computeCost, 15000);    // 100 users * 150
  assert.equal(onPrem.upfrontCost, 240000);
  assert.equal(onPrem.powerAndUpkeepMonthly, 3000);
});

test('validateWorkloadInput rejects invalid inputs with clear field errors', () => {
  const bad = validateWorkloadInput({
    users: 0,
    storageGb: -5,
    dataOutGb: 'abc',
    vmSize: 'gigantic',
    trafficCurve: [10, 20],
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.users);
  assert.ok(bad.errors.storageGb);
  assert.ok(bad.errors.dataOutGb);
  assert.ok(bad.errors.vmSize);
  assert.ok(bad.errors.trafficCurve);
});

test('deterministicParse extracts users, storage, transfer, peak req/s, and on-campus flag', () => {
  const parsed = deterministicParse(
    'College ERP for 1500 students with 300 GB storage, 400 GB transfer, peak 320 req/s, data must stay on campus'
  );
  assert.equal(parsed.workload.users, 1500);
  assert.equal(parsed.workload.storageGb, 300);
  assert.equal(parsed.workload.dataOutGb, 400);
  assert.equal(parsed.workload.dataOnCampus, true);
  assert.equal(Math.max(...parsed.workload.trafficCurve), 320);
});

test('deterministicParse keeps an explicitly named workload name', () => {
  const parsed = deterministicParse(
    'College ERP named Campus Video Portal for 1500 students, peak traffic 320 req/s'
  );

  assert.equal(parsed.workload.name, 'Campus Video Portal');
});

test('Vercel uses in-memory storage when DATABASE_URL is missing', async () => {
  const originalEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    USE_MEMORY_DB: process.env.USE_MEMORY_DB,
    VERCEL: process.env.VERCEL,
  };

  try {
    delete process.env.DATABASE_URL;
    delete process.env.USE_MEMORY_DB;
    process.env.VERCEL = '1';

    const db = await createDatabase();
    try {
      assert.equal(db.mode, 'sqlite-memory');
      assert.ok((await db.list()).length > 0);
    } finally {
      await db.close();
    }
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('Vercel Express entrypoint serves health and API routes after lazy initialization', async () => {
  const originalEnv = {
    DATABASE_URL: process.env.DATABASE_URL,
    USE_MEMORY_DB: process.env.USE_MEMORY_DB,
    VERCEL: process.env.VERCEL,
  };
  const entrypoint = require.resolve('../backend/src/server');
  let server;

  try {
    delete process.env.DATABASE_URL;
    delete process.env.USE_MEMORY_DB;
    process.env.VERCEL = '1';
    delete require.cache[entrypoint];

    const app = require(entrypoint);
    server = app.listen(0);
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const health = await fetch(`${baseUrl}/health`);
    const config = await fetch(`${baseUrl}/api/config`);

    assert.equal(health.status, 200);
    assert.equal(config.status, 200);
    assert.equal((await config.json()).systemParameters.targetUtilisation, 0.7);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    delete require.cache[entrypoint];
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
