/**
 * CloudWise — Recommendation Engine
 * Evaluates rules from cloudParams.js in priority order and returns
 * one Service Model (IaaS / PaaS / SaaS) and one Deployment Model
 * (Public / Private / Hybrid / Community) with explicit reasoning.
 */

const { RECOMMENDATION_RULES } = require('../config/cloudParams');

function computeTrafficStats(trafficCurve) {
  const peakRps = Math.max(...trafficCurve);
  const minRps = Math.min(...trafficCurve);
  const avgRps = trafficCurve.reduce((sum, v) => sum + v, 0) / trafficCurve.length;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;
  const peakHour = trafficCurve.indexOf(peakRps);

  return {
    peakRps: round2(peakRps),
    minRps: round2(minRps),
    avgRps: round2(avgRps),
    peakToAvgRatio: round2(peakToAvgRatio),
    peakHour,
  };
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function getServiceRecommendation(workload, stats) {
  const { users, storageGb, dataOutGb, osControl, dataOnCampus } = workload;
  const { peakRps, peakToAvgRatio } = stats;

  if (osControl) {
    return buildResult(
      RECOMMENDATION_RULES.serviceRules[0],
      `You requested OS-level control, which requires dedicated virtual machines for full root access and custom system configuration.`
    );
  }

  if (dataOnCampus) {
    return buildResult(
      RECOMMENDATION_RULES.serviceRules[1],
      `Your workload requires data to stay on campus, so managing dedicated compute nodes (IaaS) gives you direct infrastructure control.`
    );
  }

  if (peakRps <= 40 && users <= 250 && storageGb <= 100 && dataOutGb <= 200) {
    return buildResult(
      RECOMMENDATION_RULES.serviceRules[2],
      `With ${users} users, peak traffic of ${peakRps} req/s, ${storageGb} GB storage, and ${dataOutGb} GB transfer, a managed SaaS subscription minimizes operational work.`
    );
  }

  if (peakToAvgRatio >= 1.8) {
    return buildResult(
      RECOMMENDATION_RULES.serviceRules[3],
      `Your peak-to-average traffic ratio is ${peakToAvgRatio}x (peak ${peakRps} req/s vs average ${stats.avgRps} req/s). Managed PaaS scales elastically to absorb spikes without manual VM management.`
    );
  }

  if (users >= 500 && peakRps <= 200) {
    return buildResult(
      RECOMMENDATION_RULES.serviceRules[4],
      `With ${users} users and moderate peak load (${peakRps} req/s), PaaS avoids high per-user SaaS subscription fees while removing OS maintenance.`
    );
  }

  return buildResult(
    RECOMMENDATION_RULES.serviceRules[5],
    `Since OS-level access is not required, PaaS delivers pay-as-you-go scaling and measured billing with minimal operational overhead.`
  );
}

function getDeploymentRecommendation(workload, stats) {
  const { dataOnCampus, communityShared } = workload;
  const { peakRps, peakToAvgRatio } = stats;

  if (dataOnCampus && (peakToAvgRatio >= 2.0 || peakRps > 400)) {
    return buildResult(
      RECOMMENDATION_RULES.deploymentRules[0],
      `Data must stay on campus, yet traffic spikes sharply (${peakToAvgRatio}x peak-to-average, ${peakRps} req/s peak). Hybrid keeps sensitive data local while bursting spikes to the cloud.`
    );
  }

  if (dataOnCampus) {
    return buildResult(
      RECOMMENDATION_RULES.deploymentRules[1],
      `Data must remain on campus and traffic stays steady (${peakRps} req/s peak, ${peakToAvgRatio}x ratio), making a Private deployment the cleanest fit.`
    );
  }

  if (communityShared) {
    return buildResult(
      RECOMMENDATION_RULES.deploymentRules[2],
      `Because this workload is shared across partner institutions or labs, a Community cloud lets participating groups share infrastructure and governance.`
    );
  }

  return buildResult(
    RECOMMENDATION_RULES.deploymentRules[3],
    `No on-campus data residency or shared-institution constraint applies, so Public cloud maximizes elasticity with zero upfront hardware investment.`
  );
}

function buildResult(rule, reason) {
  return {
    model: rule.outcome,
    ruleId: rule.id,
    ruleCondition: rule.condition,
    reason,
    generalRationale: rule.rationale,
  };
}

function recommend(workload) {
  const trafficStats = computeTrafficStats(workload.trafficCurve);
  const service = getServiceRecommendation(workload, trafficStats);
  const deployment = getDeploymentRecommendation(workload, trafficStats);

  return {
    serviceModel: service.model,
    serviceRuleId: service.ruleId,
    serviceRuleCondition: service.ruleCondition,
    serviceGeneralRationale: service.generalRationale,
    serviceReason: service.reason,
    deploymentModel: deployment.model,
    deploymentRuleId: deployment.ruleId,
    deploymentRuleCondition: deployment.ruleCondition,
    deploymentGeneralRationale: deployment.generalRationale,
    deploymentReason: deployment.reason,
    trafficStats,
    summary: `Recommended ${service.model} on a ${deployment.model} deployment (${service.ruleId} + ${deployment.ruleId}).`,
  };
}

module.exports = {
  recommend,
  computeTrafficStats,
};
