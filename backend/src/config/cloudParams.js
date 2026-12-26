/**
 * CloudWise — Single Source of Truth Configuration
 *
 * ALL system parameters and ABES Cloud rate card values from the
 * Cloud Hackathon 2026 Problem 2 specification (Page 1) live in this file.
 * Change a value here and every calculation, chart, API response, and rule
 * page updates automatically.
 */

const SYSTEM_PARAMETERS = Object.freeze({
  targetUtilisation: 0.7,     // 70% target utilisation per instance
  minInstances: 1,            // Minimum 1 instance at every hour
  scaleUpDelayHours: 1,       // A new instance serves traffic only from the next hour
  daysInMonth: 30,            // 30-day billing month
  hoursPerDay: 24,            // 24-hour traffic curve
  hoursInMonth: 720,          // 30 * 24 = 720 hours
  onPremiseAmortMonths: 36,   // One-time hardware cost amortized over 36 months
  breakEvenHorizonMonths: 36, // Default break-even chart horizon
});

/**
 * Fictional ABES Cloud Rate Card (INR)
 * No real provider calculator gives these numbers. All costs are simulated.
 */
const RATE_CARD = Object.freeze({
  currency: 'INR',
  currencySymbol: '₹',
  iaasVms: {
    small: {
      id: 'small',
      label: 'IaaS VM Small',
      specs: '2 vCPU, 4 GB RAM',
      hourlyRate: 4,
      capacityRps: 100,
    },
    medium: {
      id: 'medium',
      label: 'IaaS VM Medium',
      specs: '4 vCPU, 8 GB RAM',
      hourlyRate: 8,
      capacityRps: 200,
    },
    large: {
      id: 'large',
      label: 'IaaS VM Large',
      specs: '8 vCPU, 16 GB RAM',
      hourlyRate: 16,
      capacityRps: 400,
    },
  },
  reservedIaaS: {
    discountRate: 0.4,       // 40% off on-demand hourly price
    billingHours: 720,       // Charged for all 720 hours of the month
  },
  paas: {
    id: 'paas',
    label: 'PaaS App Instance',
    specs: 'Managed runtime, scales 1 instance at a time',
    hourlyRate: 6,
    capacityRps: 150,
  },
  saas: {
    id: 'saas',
    label: 'SaaS Subscription',
    specs: 'Managed application, unlimited capacity',
    monthlyPerUser: 150,
  },
  onPremise: {
    id: 'on-premise',
    label: 'On-Premise Server',
    specs: 'Equivalent to VM Large (8 vCPU, 16 GB RAM)',
    upfrontPerServer: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeepPerServer: 3000,
    capacityRps: 400,
  },
  storage: {
    monthlyPerGb: 2,
  },
  dataTransferOut: {
    perGb: 5,
  },
});

/**
 * Workload Templates for quick one-click setup in the frontend.
 */
const WORKLOAD_TEMPLATES = Object.freeze([
  {
    id: 'college-erp',
    name: 'College ERP',
    description: 'Academic portal with heavy daytime lectures, attendance, and exam-hour spikes.',
    users: 1200,
    storageGb: 250,
    dataOutGb: 300,
    osControl: false,
    dataOnCampus: true,
    communityShared: false,
    vmSize: 'medium',
    trafficCurve: [
      15, 12, 10, 10, 12, 20,
      45, 95, 190, 290, 340, 360,
      260, 310, 350, 320, 240, 170,
      120, 95, 80, 55, 35, 20,
    ],
  },
  {
    id: 'food-delivery',
    name: 'Food Delivery',
    description: 'Sharp lunch (12:00-14:00) and dinner (19:00-22:00) demand surges.',
    users: 600,
    storageGb: 80,
    dataOutGb: 450,
    osControl: false,
    dataOnCampus: false,
    communityShared: false,
    vmSize: 'medium',
    trafficCurve: [
      35, 20, 15, 12, 12, 20,
      40, 75, 95, 110, 160, 320,
      490, 440, 220, 140, 170, 260,
      410, 560, 520, 360, 180, 80,
    ],
  },
  {
    id: 'ecommerce-sale',
    name: 'E-Commerce Flash Sale',
    description: 'Low baseline traffic with sudden high-concurrency promotional bursts.',
    users: 2500,
    storageGb: 400,
    dataOutGb: 900,
    osControl: true,
    dataOnCampus: false,
    communityShared: false,
    vmSize: 'large',
    trafficCurve: [
      40, 30, 25, 20, 25, 45,
      90, 150, 240, 360, 480, 620,
      850, 780, 540, 420, 510, 680,
      790, 920, 840, 580, 290, 120,
    ],
  },
  {
    id: 'startup-saas',
    name: 'Incubation SaaS MVP',
    description: 'Steady low-traffic internal tool for a small student startup team.',
    users: 120,
    storageGb: 40,
    dataOutGb: 90,
    osControl: false,
    dataOnCampus: false,
    communityShared: false,
    vmSize: 'small',
    trafficCurve: [
      5, 4, 4, 4, 5, 8,
      12, 18, 24, 30, 36, 38,
      32, 34, 35, 33, 28, 22,
      18, 15, 12, 10, 8, 6,
    ],
  },
  {
    id: 'campus-community',
    name: 'Shared Research Lab',
    description: 'Collaborative analytics portal shared across partner colleges and labs.',
    users: 450,
    storageGb: 500,
    dataOutGb: 250,
    osControl: true,
    dataOnCampus: false,
    communityShared: true,
    vmSize: 'medium',
    trafficCurve: [
      20, 18, 15, 15, 18, 25,
      50, 90, 130, 175, 195, 210,
      190, 205, 220, 200, 180, 150,
      110, 85, 65, 45, 35, 25,
    ],
  },
]);

/**
 * Complete catalog of Recommendation Engine rules.
 * Rendered directly on the "How We Decide" page so code and docs never drift.
 */
const RECOMMENDATION_RULES = Object.freeze({
  serviceRules: [
    {
      id: 'S1',
      priority: 1,
      condition: 'OS-level control is required',
      outcome: 'IaaS',
      rationale:
        'Custom operating system settings, root access, or system-level packages require full virtual machines instead of a locked runtime.',
    },
    {
      id: 'S2',
      priority: 2,
      condition: 'Data must stay on campus (OS control not required)',
      outcome: 'IaaS',
      rationale:
        'On-campus residency requires direct control over dedicated compute nodes or local servers rather than multi-tenant managed subscriptions.',
    },
    {
      id: 'S3',
      priority: 3,
      condition: 'Peak traffic <= 40 req/s, users <= 250, storage <= 100 GB, and transfer <= 200 GB',
      outcome: 'SaaS',
      rationale:
        'Small, low-traffic teams minimize maintenance overhead with predictable per-user subscriptions and zero server management.',
    },
    {
      id: 'S4',
      priority: 4,
      condition: 'Peak-to-average traffic ratio >= 1.8',
      outcome: 'PaaS',
      rationale:
        'Spiky workloads benefit from managed horizontal scaling one instance at a time without manually patching or maintaining VMs.',
    },
    {
      id: 'S5',
      priority: 5,
      condition: 'Users >= 500 and peak traffic <= 200 req/s',
      outcome: 'PaaS',
      rationale:
        'Large user counts make per-user SaaS pricing costly, while moderate traffic runs economically on managed PaaS instances.',
    },
    {
      id: 'S6',
      priority: 6,
      condition: 'Default when OS-level control is not needed',
      outcome: 'PaaS',
      rationale:
        'PaaS balances cost efficiency, measured pay-as-you-go billing, and low operational effort for most modern startup workloads.',
    },
  ],
  deploymentRules: [
    {
      id: 'D1',
      priority: 1,
      condition: 'Data must stay on campus AND (peak-to-average ratio >= 2.0 OR peak traffic > 400 req/s)',
      outcome: 'Hybrid',
      rationale:
        'Sensitive data stays safely on campus while elastic public cloud capacity handles sudden traffic bursts without buying idle peak servers.',
    },
    {
      id: 'D2',
      priority: 2,
      condition: 'Data must stay on campus (steady traffic within local server range)',
      outcome: 'Private',
      rationale:
        'A dedicated private deployment satisfies strict campus data residency and governance requirements for predictable workloads.',
    },
    {
      id: 'D3',
      priority: 3,
      condition: 'Shared across partner institutions or labs (community workload)',
      outcome: 'Community',
      rationale:
        'Multiple organizations with shared compliance goals (such as colleges or incubation cells) share infrastructure cost and governance.',
    },
    {
      id: 'D4',
      priority: 4,
      condition: 'Default when no on-campus or community restriction applies',
      outcome: 'Public',
      rationale:
        'Public cloud offers instant on-demand provisioning, high elasticity, zero upfront hardware spend, and measured pay-as-you-go pricing.',
    },
  ],
});

module.exports = {
  SYSTEM_PARAMETERS,
  RATE_CARD,
  WORKLOAD_TEMPLATES,
  RECOMMENDATION_RULES,
};
