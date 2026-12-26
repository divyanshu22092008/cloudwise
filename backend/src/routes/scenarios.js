const express = require('express');
const { nanoid } = require('nanoid');
const { validateWorkloadInput } = require('../engine/validator');
const { estimateWorkload } = require('../engine/calculator');

function createScenariosRouter(db) {
  const router = express.Router();

  // List all saved scenarios (lightweight summaries)
  router.get('/', async (_req, res, next) => {
    try {
      const items = await db.list();
      const summaries = items.map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        templateUsed: s.templateUsed,
        users: s.workload.users,
        storageGb: s.workload.storageGb,
        dataOutGb: s.workload.dataOutGb,
        vmSize: s.workload.vmSize,
        osControl: s.workload.osControl,
        dataOnCampus: s.workload.dataOnCampus,
        communityShared: s.workload.communityShared,
        peakRps: s.estimate.trafficStats.peakRps,
        recommendedService: s.recommendedService,
        recommendedDeployment: s.recommendedDeployment,
        lowestMonthlyCost: s.lowestMonthlyCost,
        lowestCostOptionName: s.estimate.lowestCostOption.name,
        slaBreachCount: s.estimate.elasticity.selected.slaBreachCount,
        overProvisioningWastePct: s.estimate.elasticity.selected.overProvisioningWastePct,
        shareUrl: s.shareUrl,
        createdAt: s.createdAt,
      }));
      res.json({ scenarios: summaries, count: summaries.length });
    } catch (err) {
      next(err);
    }
  });

  // Side-by-side comparison of two saved scenarios
  router.get('/compare', async (req, res, next) => {
    try {
      const idA = String(req.query.a || '').trim();
      const idB = String(req.query.b || '').trim();

      if (!idA || !idB) {
        return res.status(400).json({
          error: 'Both query parameters "a" and "b" are required to compare two scenarios.',
        });
      }

      if (idA === idB) {
        return res.status(400).json({
          error: 'Please choose two different scenarios to compare side by side.',
        });
      }

      const [scenarioA, scenarioB] = await Promise.all([db.getById(idA), db.getById(idB)]);
      if (!scenarioA || !scenarioB) {
        return res.status(404).json({
          error: !scenarioA && !scenarioB
            ? 'Neither selected scenario could be found.'
            : !scenarioA
              ? `Scenario "${idA}" was not found.`
              : `Scenario "${idB}" was not found.`,
        });
      }

      const costRows = scenarioA.estimate.costComparison.map((optA) => {
        const optB = scenarioB.estimate.costComparison.find((item) => item.id === optA.id);
        const diff = optB ? Math.round((optB.totalMonthlyCost - optA.totalMonthlyCost) * 100) / 100 : 0;
        return {
          id: optA.id,
          name: optA.shortName,
          scenarioA: optA.totalMonthlyCost,
          scenarioB: optB ? optB.totalMonthlyCost : 0,
          differenceBMinusA: diff,
          cheaper: diff > 0 ? 'A' : diff < 0 ? 'B' : 'Tie',
        };
      });

      return res.json({
        scenarioA,
        scenarioB,
        costComparison: costRows,
        deltas: {
          users: scenarioB.workload.users - scenarioA.workload.users,
          peakRps: Math.round((scenarioB.estimate.trafficStats.peakRps - scenarioA.estimate.trafficStats.peakRps) * 100) / 100,
          lowestMonthlyCost: Math.round((scenarioB.lowestMonthlyCost - scenarioA.lowestMonthlyCost) * 100) / 100,
          slaBreaches: scenarioB.estimate.elasticity.selected.slaBreachCount - scenarioA.estimate.elasticity.selected.slaBreachCount,
          wastePct: Math.round((scenarioB.estimate.elasticity.selected.overProvisioningWastePct - scenarioA.estimate.elasticity.selected.overProvisioningWastePct) * 100) / 100,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Get a single saved scenario by ID
  router.get('/:id', async (req, res, next) => {
    try {
      const scenario = await db.getById(req.params.id);
      if (!scenario) {
        return res.status(404).json({
          error: `Scenario "${req.params.id}" was not found.`,
        });
      }
      return res.json(scenario);
    } catch (err) {
      next(err);
    }
  });

  // Save a new scenario
  router.post('/', async (req, res, next) => {
    try {
      const validation = validateWorkloadInput(req.body, { requireName: true });
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Validation failed. Please review the highlighted fields.',
          fields: validation.errors,
        });
      }

      const id = nanoid(10).toLowerCase().replace(/[^a-z0-9]/g, 'x');
      const estimate = estimateWorkload(validation.data);
      const saved = await db.create(id, validation.data, estimate);
      return res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  });

  // Delete a saved scenario
  router.delete('/:id', async (req, res, next) => {
    try {
      const deleted = await db.delete(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          error: `Scenario "${req.params.id}" was not found.`,
        });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createScenariosRouter };
