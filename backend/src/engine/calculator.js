/**
 * CloudWise — Cost, Elasticity, Mixed Plan & Break-Even Calculation Engine
 * Uses ONLY values from src/config/cloudParams.js (ABES Cloud rate card).
 */

const { SYSTEM_PARAMETERS, RATE_CARD } = require('../config/cloudParams');
const { recommend, computeTrafficStats } = require('./recommender');

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

/**
 * Core formula from Page 1:
 * instances needed = max(minInstances, ceil(rps / (capacity * targetUtilisation)))
 */
function calculateInstancesNeeded(rps, capacityRps) {
  const effectiveCapacityPerInstance = capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
  if (effectiveCapacityPerInstance <= 0) {
    return SYSTEM_PARAMETERS.minInstances;
  }
  const raw = Math.ceil(rps / effectiveCapacityPerInstance);
  return Math.max(SYSTEM_PARAMETERS.minInstances, raw);
}

/**
 * Simulate 24-hour elasticity with scale-up delay (default 1 hour).
 */
function simulateElasticity(trafficCurve, option) {
  const { hourlyRate, capacityRps, id, label } = option;
  const delay = SYSTEM_PARAMETERS.scaleUpDelayHours;
  const targetUtil = SYSTEM_PARAMETERS.targetUtilisation;
  const effectivePerInstance = capacityRps * targetUtil;

  const needed = trafficCurve.map((rps) => calculateInstancesNeeded(rps, capacityRps));
  const peakInstances = Math.max(...needed);
  const minNeededInstances = Math.min(...needed);

  // Scale-up delay simulation:
  // Hour 0 begins warmed at needed[0] (or steady baseline).
  // For hour h >= 1, instances requested at (h - delay) become available at hour h.
  // Scaling down happens immediately; scaling up waits for the delay window.
  const active = [];
  const hourly = [];
  const slaBreaches = [];

  for (let h = 0; h < SYSTEM_PARAMETERS.hoursPerDay; h += 1) {
    const rps = trafficCurve[h];
    const neededCount = needed[h];

    let activeCount;
    if (h === 0) {
      activeCount = neededCount;
    } else {
      const availableAfterDelay = h >= delay ? needed[h - delay] : needed[0];
      // If scaling up, capped at what was ready from delay window; if scaling down, match needed immediately
      activeCount = Math.max(
        SYSTEM_PARAMETERS.minInstances,
        Math.min(neededCount, availableAfterDelay)
      );
    }

    const effectiveCapacity = round2(activeCount * effectivePerInstance);
    const maxCapacity = round2(activeCount * capacityRps);
    const isBreach = activeCount < neededCount;
    const deficitInstances = Math.max(0, neededCount - activeCount);
    const targetDemandGapRps = isBreach ? round2(Math.max(0, rps - effectiveCapacity)) : 0;
    const utilisationPct = maxCapacity > 0 ? round2((rps / maxCapacity) * 100) : 0;

    const point = {
      hour: h,
      label: formatHour(h),
      rps: round2(rps),
      neededInstances: neededCount,
      activeInstances: activeCount,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps: effectiveCapacity,
      maxCapacityRps: maxCapacity,
      utilisationPct,
      isBreach,
      deficitInstances,
      targetDemandGapRps,
      hourlyCostElastic: round2(neededCount * hourlyRate),
      hourlyCostFixed: round2(peakInstances * hourlyRate),
    };

    active.push(activeCount);
    hourly.push(point);

    if (isBreach) {
      slaBreaches.push({
        hour: h,
        label: formatHour(h),
        rps: round2(rps),
        activeInstances: activeCount,
        neededInstances: neededCount,
        deficitInstances,
        effectiveCapacityRps: effectiveCapacity,
        targetDemandGapRps,
        reason: `Traffic jumped from ${trafficCurve[h - 1]} to ${rps} req/s; ${deficitInstances} new instance${deficitInstances > 1 ? 's' : ''} started booting and will serve from ${formatHour((h + 1) % 24)}.`,
      });
    }
  }

  const totalElasticInstanceHoursDay = needed.reduce((sum, n) => sum + n, 0);
  const totalActiveInstanceHoursDay = active.reduce((sum, n) => sum + n, 0);
  const totalFixedInstanceHoursDay = peakInstances * SYSTEM_PARAMETERS.hoursPerDay;
  const wastedInstanceHoursDay = totalFixedInstanceHoursDay - totalElasticInstanceHoursDay;

  const overProvisioningWastePct =
    totalFixedInstanceHoursDay > 0
      ? round2((wastedInstanceHoursDay / totalFixedInstanceHoursDay) * 100)
      : 0;

  const monthlyElasticComputeCost = round2(
    totalElasticInstanceHoursDay * SYSTEM_PARAMETERS.daysInMonth * hourlyRate
  );
  const monthlyFixedComputeCost = round2(
    totalFixedInstanceHoursDay * SYSTEM_PARAMETERS.daysInMonth * hourlyRate
  );
  const moneySavedByScalingMonthly = round2(monthlyFixedComputeCost - monthlyElasticComputeCost);

  return {
    optionId: id,
    optionLabel: label,
    capacityRps,
    hourlyRate,
    peakInstances,
    minInstances: minNeededInstances,
    scaleUpDelayHours: delay,
    targetUtilisationPct: round2(targetUtil * 100),
    totalElasticInstanceHoursDay,
    totalActiveInstanceHoursDay,
    totalFixedInstanceHoursDay,
    wastedInstanceHoursDay,
    overProvisioningWastePct,
    monthlyElasticComputeCost,
    monthlyFixedComputeCost,
    moneySavedByScalingMonthly,
    slaBreachCount: slaBreaches.length,
    slaBreaches,
    hourly,
  };
}

/**
 * Bonus: Mixed Plan Optimizer
 * Finds the exact integer number of Reserved IaaS instances (R) for base load
 * plus On-Demand instances for peaks that minimizes monthly compute cost.
 */
function calculateOptimalMixedPlan(trafficCurve, vm, storageCost, transferCost) {
  const needed = trafficCurve.map((rps) => calculateInstancesNeeded(rps, vm.capacityRps));
  const peakInstances = Math.max(...needed);
  const reservedHourlyRate = round2(vm.hourlyRate * (1 - RATE_CARD.reservedIaaS.discountRate));
  const reservedBillingHours = RATE_CARD.reservedIaaS.billingHours;
  const days = SYSTEM_PARAMETERS.daysInMonth;

  const candidates = [];
  let best = null;

  for (let r = 0; r <= peakInstances; r += 1) {
    // Reserved instances are billed for the full reserved billing window.
    // On-demand instances cover only the hourly base-load deficit in each day.
    const reservedComputeCost = round2(r * reservedBillingHours * reservedHourlyRate);
    const onDemandBurstHoursDay = needed.reduce((sum, n) => sum + Math.max(0, n - r), 0);
    const onDemandBurstHoursMonth = round2(onDemandBurstHoursDay * days);
    const onDemandComputeCost = round2(onDemandBurstHoursMonth * vm.hourlyRate);
    const totalComputeCost = round2(reservedComputeCost + onDemandComputeCost);

    const row = {
      reservedInstances: r,
      maxOnDemandBurstInstances: Math.max(0, peakInstances - r),
      onDemandBurstHoursMonth,
      reservedComputeCost,
      onDemandComputeCost,
      computeCost: totalComputeCost,
      storageCost,
      transferCost,
      totalMonthlyCost: round2(totalComputeCost + storageCost + transferCost),
    };

    candidates.push(row);
    if (!best || row.computeCost < best.computeCost) {
      best = row;
    }
  }

  const pureOnDemand = candidates[0];
  const pureReserved = candidates[candidates.length - 1];

  return {
    vmSize: vm.id,
    vmLabel: vm.label,
    reservedHourlyRate,
    onDemandHourlyRate: vm.hourlyRate,
    ...best,
    savingsVsPureOnDemand: round2(pureOnDemand.computeCost - best.computeCost),
    savingsVsPureReserved: round2(pureReserved.computeCost - best.computeCost),
    savingsPctVsOnDemand:
      pureOnDemand.computeCost > 0
        ? round2(((pureOnDemand.computeCost - best.computeCost) / pureOnDemand.computeCost) * 100)
        : 0,
    savingsPctVsReserved:
      pureReserved.computeCost > 0
        ? round2(((pureReserved.computeCost - best.computeCost) / pureReserved.computeCost) * 100)
        : 0,
    candidates,
  };
}

/**
 * Bonus: Break-even analysis comparing cumulative On-Premise spend vs Cloud options
 * from month 1 to breakEvenHorizonMonths (36 months).
 */
function calculateBreakEven(onPremise, cloudOptions, horizonMonths = SYSTEM_PARAMETERS.breakEvenHorizonMonths) {
  const onPremUpfront = onPremise.upfrontCost;
  const onPremRecurring = onPremise.powerAndUpkeepMonthly + onPremise.storageCost + onPremise.transferCost;

  const series = [];
  for (let m = 0; m <= horizonMonths; m += 1) {
    const point = {
      month: m,
      label: m === 0 ? 'Start' : `M${m}`,
      onPremise: round2(onPremUpfront + m * onPremRecurring),
      onDemandIaaS: round2(m * cloudOptions.onDemandIaaS.totalMonthlyCost),
      reservedIaaS: round2(m * cloudOptions.reservedIaaS.totalMonthlyCost),
      mixedPlan: round2(m * cloudOptions.mixedPlan.totalMonthlyCost),
      paas: round2(m * cloudOptions.paas.totalMonthlyCost),
      saas: round2(m * cloudOptions.saas.totalMonthlyCost),
    };
    series.push(point);
  }

  function findBreakEvenMonth(monthlyCloudCost) {
    if (monthlyCloudCost <= onPremRecurring) {
      return null; // On-premise never catches up within any finite horizon
    }
    const exactMonth = onPremUpfront / (monthlyCloudCost - onPremRecurring);
    const ceilMonth = Math.ceil(exactMonth);
    return {
      exactMonth: round2(exactMonth),
      month: ceilMonth,
      withinHorizon: ceilMonth <= horizonMonths,
    };
  }

  return {
    horizonMonths,
    onPremUpfront,
    onPremRecurringMonthly: round2(onPremRecurring),
    vsOnDemandIaaS: findBreakEvenMonth(cloudOptions.onDemandIaaS.totalMonthlyCost),
    vsReservedIaaS: findBreakEvenMonth(cloudOptions.reservedIaaS.totalMonthlyCost),
    vsMixedPlan: findBreakEvenMonth(cloudOptions.mixedPlan.totalMonthlyCost),
    vsPaaS: findBreakEvenMonth(cloudOptions.paas.totalMonthlyCost),
    vsSaaS: findBreakEvenMonth(cloudOptions.saas.totalMonthlyCost),
    series,
  };
}

/**
 * Full workload estimation combining recommendation, all 6 cost models,
 * elasticity simulations (selected IaaS VM + PaaS), mixed plan, and break-even.
 */
function estimateWorkload(workload) {
  const trafficStats = computeTrafficStats(workload.trafficCurve);
  const recommendation = recommend(workload);
  const selectedVm = RATE_CARD.iaasVms[workload.vmSize];

  const storageCost = round2(workload.storageGb * RATE_CARD.storage.monthlyPerGb);
  const transferCost = round2(workload.dataOutGb * RATE_CARD.dataTransferOut.perGb);

  // Elasticity simulations for all VM sizes & PaaS so user can explore seamlessly
  const iaasSimulations = {
    small: simulateElasticity(workload.trafficCurve, RATE_CARD.iaasVms.small),
    medium: simulateElasticity(workload.trafficCurve, RATE_CARD.iaasVms.medium),
    large: simulateElasticity(workload.trafficCurve, RATE_CARD.iaasVms.large),
  };
  const paasSimulation = simulateElasticity(workload.trafficCurve, RATE_CARD.paas);
  const selectedIaasSim = iaasSimulations[workload.vmSize];

  // 1. On-Demand IaaS (selected VM size, elastic hourly billing)
  const onDemandIaaS = {
    id: 'on-demand-iaas',
    name: `On-Demand ${selectedVm.label}`,
    shortName: 'On-Demand IaaS',
    category: 'IaaS',
    specs: `${selectedVm.specs} (${selectedVm.capacityRps} req/s, ₹${selectedVm.hourlyRate}/hr)`,
    computeCost: selectedIaasSim.monthlyElasticComputeCost,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(selectedIaasSim.monthlyElasticComputeCost + storageCost + transferCost),
    notes: `${selectedIaasSim.totalElasticInstanceHoursDay * SYSTEM_PARAMETERS.daysInMonth} instance-hours/month (elastic). Peak: ${selectedIaasSim.peakInstances} VM(s).`,
    formula: 'compute = sum(hourly needed instances) x 30 days x hourly on-demand rate',
  };

  // 2. Reserved IaaS (40% off, 720 hrs/month for peak instances)
  const reservedHourlyRate = round2(selectedVm.hourlyRate * (1 - RATE_CARD.reservedIaaS.discountRate));
  const reservedCompute = round2(
    selectedIaasSim.peakInstances *
      RATE_CARD.reservedIaaS.billingHours *
      reservedHourlyRate
  );
  const reservedIaaS = {
    id: 'reserved-iaas',
    name: `Reserved ${selectedVm.label}`,
    shortName: 'Reserved IaaS',
    category: 'IaaS',
    specs: `${selectedIaasSim.peakInstances} × ${selectedVm.specs} (₹${reservedHourlyRate}/hr × 720 hrs)`,
    computeCost: reservedCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(reservedCompute + storageCost + transferCost),
    notes: `${RATE_CARD.reservedIaaS.discountRate * 100}% discount charged across all ${RATE_CARD.reservedIaaS.billingHours} hours/month for ${selectedIaasSim.peakInstances} peak VM(s).`,
    formula: `compute = peak instances x ${RATE_CARD.reservedIaaS.billingHours} hours x on-demand hourly rate x (1 - ${RATE_CARD.reservedIaaS.discountRate})`,
  };

  // 3. Mixed Plan (Bonus: optimal reserved base + on-demand peak)
  const mixedPlanDetail = calculateOptimalMixedPlan(
    workload.trafficCurve,
    selectedVm,
    storageCost,
    transferCost
  );
  const mixedPlan = {
    id: 'mixed-plan',
    name: `Mixed Plan (${selectedVm.label})`,
    shortName: 'Mixed Plan',
    category: 'IaaS (Bonus)',
    specs: `${mixedPlanDetail.reservedInstances} reserved + up to ${mixedPlanDetail.maxOnDemandBurstInstances} on-demand`,
    computeCost: mixedPlanDetail.computeCost,
    storageCost,
    transferCost,
    totalMonthlyCost: mixedPlanDetail.totalMonthlyCost,
    notes: `Cheapest mix saves ₹${mixedPlanDetail.savingsVsPureOnDemand.toLocaleString('en-IN')} vs on-demand and ₹${mixedPlanDetail.savingsVsPureReserved.toLocaleString('en-IN')} vs reserved.`,
    formula: 'compute = reserved instances x reserved hours x reserved rate + sum(hourly burst instances) x 30 days x on-demand rate',
  };

  // 4. PaaS App Instance
  const paas = {
    id: 'paas',
    name: 'PaaS App Instance',
    shortName: 'PaaS',
    category: 'PaaS',
    specs: `${RATE_CARD.paas.capacityRps} req/s per instance, ₹${RATE_CARD.paas.hourlyRate}/hr`,
    computeCost: paasSimulation.monthlyElasticComputeCost,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(paasSimulation.monthlyElasticComputeCost + storageCost + transferCost),
    notes: `${paasSimulation.totalElasticInstanceHoursDay * SYSTEM_PARAMETERS.daysInMonth} instance-hours/month. Peak: ${paasSimulation.peakInstances} instance(s).`,
  };

  // 5. SaaS Subscription
  const saasCompute = round2(workload.users * RATE_CARD.saas.monthlyPerUser);
  const saas = {
    id: 'saas',
    name: 'SaaS Subscription',
    shortName: 'SaaS',
    category: 'SaaS',
    specs: `${workload.users.toLocaleString('en-IN')} users × ₹${RATE_CARD.saas.monthlyPerUser}/user/month`,
    computeCost: saasCompute,
    storageCost,
    transferCost,
    totalMonthlyCost: round2(saasCompute + storageCost + transferCost),
    notes: `Unlimited traffic capacity. Storage and outbound transfer shown separately using the ABES Cloud rate card.`,
  };

  // 6. On-Premise Server (= VM Large, amortized over 36 months + power & upkeep)
  const onPremServers = calculateInstancesNeeded(trafficStats.peakRps, RATE_CARD.onPremise.capacityRps);
  const upfrontCost = onPremServers * RATE_CARD.onPremise.upfrontPerServer;
  const hardwareAmortizedMonthly = round2(upfrontCost / RATE_CARD.onPremise.amortizationMonths);
  const powerAndUpkeepMonthly = onPremServers * RATE_CARD.onPremise.monthlyPowerAndUpkeepPerServer;
  const onPremCompute = round2(hardwareAmortizedMonthly + powerAndUpkeepMonthly);
  const onPremise = {
    id: 'on-premise',
    name: 'On-Premise Server',
    shortName: 'On-Premise',
    category: 'Private Infra',
    specs: `${onPremServers} server(s) (= VM Large, 400 req/s each)`,
    upfrontCost,
    serversNeeded: onPremServers,
    hardwareAmortizedMonthly,
    powerAndUpkeepMonthly,
    computeCost: onPremCompute,
    storageCost: 0,
    transferCost,
    totalMonthlyCost: round2(onPremCompute + transferCost),
    notes: `₹${upfrontCost.toLocaleString('en-IN')} upfront over 36 months + ₹${powerAndUpkeepMonthly.toLocaleString('en-IN')}/mo power & upkeep. Local disk included (₹0 storage); external egress billed at ₹5/GB.`,
  };

  const costComparison = [onDemandIaaS, reservedIaaS, mixedPlan, paas, saas, onPremise];
  const sortedByCost = [...costComparison].sort((a, b) => a.totalMonthlyCost - b.totalMonthlyCost);
  const lowestCostOption = sortedByCost[0];

  // Auto-compare all 3 VM sizes so users can spot if Small/Medium/Large is cheaper
  const vmSizeSummary = Object.values(RATE_CARD.iaasVms).map((vm) => {
    const sim = iaasSimulations[vm.id];
    const mix = calculateOptimalMixedPlan(workload.trafficCurve, vm, storageCost, transferCost);
    return {
      vmSize: vm.id,
      label: vm.label,
      specs: vm.specs,
      capacityRps: vm.capacityRps,
      hourlyRate: vm.hourlyRate,
      peakInstances: sim.peakInstances,
      onDemandMonthlyCost: round2(sim.monthlyElasticComputeCost + storageCost + transferCost),
      mixedPlanMonthlyCost: mix.totalMonthlyCost,
      slaBreachCount: sim.slaBreachCount,
    };
  });

  const breakEven = calculateBreakEven(onPremise, {
    onDemandIaaS,
    reservedIaaS,
    mixedPlan,
    paas,
    saas,
  });

  return {
    meta: {
      currency: RATE_CARD.currency,
      currencySymbol: RATE_CARD.currencySymbol,
      simulatedNotice: 'All costs are simulated using the fictional ABES Cloud rate card. Nothing is charged.',
      systemParameters: SYSTEM_PARAMETERS,
      calculatedAt: new Date().toISOString(),
    },
    workload,
    trafficStats,
    recommendation,
    unitCosts: {
      storageCost,
      transferCost,
      storageRatePerGb: RATE_CARD.storage.monthlyPerGb,
      transferRatePerGb: RATE_CARD.dataTransferOut.perGb,
    },
    costComparison,
    lowestCostOption: {
      id: lowestCostOption.id,
      name: lowestCostOption.name,
      totalMonthlyCost: lowestCostOption.totalMonthlyCost,
    },
    vmSizeSummary,
    mixedPlan: mixedPlanDetail,
    elasticity: {
      selectedOption: workload.vmSize,
      selected: selectedIaasSim,
      paas: paasSimulation,
      byOption: {
        ...iaasSimulations,
        paas: paasSimulation,
      },
    },
    breakEven,
  };
}

module.exports = {
  calculateInstancesNeeded,
  simulateElasticity,
  calculateOptimalMixedPlan,
  calculateBreakEven,
  estimateWorkload,
};
