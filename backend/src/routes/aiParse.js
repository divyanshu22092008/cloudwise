const express = require('express');
const { parseWorkloadDescription } = require('../engine/nlParser');

function createAiParseRouter() {
  const router = express.Router();

  router.post('/', async (req, res, next) => {
    try {
      const text = req.body?.description;
      const result = await parseWorkloadDescription(text);
      if (result.error) {
        return res.status(400).json({ error: result.error });
      }
      return res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createAiParseRouter };
