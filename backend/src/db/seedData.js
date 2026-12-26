/**
 * Starter sample scenarios seeded automatically when the database is empty.
 */

const { WORKLOAD_TEMPLATES } = require('../config/cloudParams');

const SEED_SCENARIOS = [
  {
    id: 'college-erp-demo',
    name: 'ABES College ERP Portal',
    description: WORKLOAD_TEMPLATES[0].description,
    templateUsed: WORKLOAD_TEMPLATES[0].id,
    users: WORKLOAD_TEMPLATES[0].users,
    storageGb: WORKLOAD_TEMPLATES[0].storageGb,
    dataOutGb: WORKLOAD_TEMPLATES[0].dataOutGb,
    osControl: WORKLOAD_TEMPLATES[0].osControl,
    dataOnCampus: WORKLOAD_TEMPLATES[0].dataOnCampus,
    communityShared: WORKLOAD_TEMPLATES[0].communityShared,
    vmSize: WORKLOAD_TEMPLATES[0].vmSize,
    trafficCurve: [...WORKLOAD_TEMPLATES[0].trafficCurve],
  },
  {
    id: 'food-app-demo',
    name: 'Campus Food Delivery App',
    description: WORKLOAD_TEMPLATES[1].description,
    templateUsed: WORKLOAD_TEMPLATES[1].id,
    users: WORKLOAD_TEMPLATES[1].users,
    storageGb: WORKLOAD_TEMPLATES[1].storageGb,
    dataOutGb: WORKLOAD_TEMPLATES[1].dataOutGb,
    osControl: WORKLOAD_TEMPLATES[1].osControl,
    dataOnCampus: WORKLOAD_TEMPLATES[1].dataOnCampus,
    communityShared: WORKLOAD_TEMPLATES[1].communityShared,
    vmSize: WORKLOAD_TEMPLATES[1].vmSize,
    trafficCurve: [...WORKLOAD_TEMPLATES[1].trafficCurve],
  },
  {
    id: 'saas-mvp-demo',
    name: 'Incubation Cell SaaS MVP',
    description: WORKLOAD_TEMPLATES[3].description,
    templateUsed: WORKLOAD_TEMPLATES[3].id,
    users: WORKLOAD_TEMPLATES[3].users,
    storageGb: WORKLOAD_TEMPLATES[3].storageGb,
    dataOutGb: WORKLOAD_TEMPLATES[3].dataOutGb,
    osControl: WORKLOAD_TEMPLATES[3].osControl,
    dataOnCampus: WORKLOAD_TEMPLATES[3].dataOnCampus,
    communityShared: WORKLOAD_TEMPLATES[3].communityShared,
    vmSize: WORKLOAD_TEMPLATES[3].vmSize,
    trafficCurve: [...WORKLOAD_TEMPLATES[3].trafficCurve],
  },
];

module.exports = { SEED_SCENARIOS };
