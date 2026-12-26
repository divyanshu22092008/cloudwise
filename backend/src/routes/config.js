const express = require('express');
const {
  SYSTEM_PARAMETERS,
  RATE_CARD,
  WORKLOAD_TEMPLATES,
  RECOMMENDATION_RULES,
} = require('../config/cloudParams');

function createConfigRouter(dbMode) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json({
      systemParameters: SYSTEM_PARAMETERS,
      rateCard: RATE_CARD,
      templates: WORKLOAD_TEMPLATES,
      rules: RECOMMENDATION_RULES,
      databaseMode: dbMode,
      aiParserMode: process.env.HF_API_TOKEN ? 'huggingface-with-fallback' : 'local-nlp-parser',
    });
  });

  return router;
}

module.exports = { createConfigRouter };
