const express = require('express');
const { validateWorkloadInput } = require('../engine/validator');
const { estimateWorkload } = require('../engine/calculator');

function createEstimateRouter() {
  const router = express.Router();

  router.post('/', (req, res) => {
    const validation = validateWorkloadInput(req.body, { requireName: false });
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Validation failed. Please review the highlighted fields.',
        fields: validation.errors,
      });
    }

    const result = estimateWorkload(validation.data);
    return res.json(result);
  });

  return router;
}

module.exports = { createEstimateRouter };
