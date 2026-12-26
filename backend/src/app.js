const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { createHealthRouter } = require('./routes/health');
const { createConfigRouter } = require('./routes/config');
const { createEstimateRouter } = require('./routes/estimate');
const { createScenariosRouter } = require('./routes/scenarios');
const { createAiParseRouter } = require('./routes/aiParse');

function createApp(db) {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
      contentSecurityPolicy: false,
    })
  );

  const allowedOrigin = process.env.CORS_ORIGIN || '*';
  app.use(
    cors({
      origin: allowedOrigin === '*' ? true : allowedOrigin.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Mandatory health endpoint (exact format from Problem 2 Page 2)
  app.use('/health', createHealthRouter());

  // REST API routes
  app.use('/api/config', createConfigRouter(db ? db.mode : 'unknown'));
  app.use('/api/estimate', createEstimateRouter());
  app.use('/api/scenarios', createScenariosRouter(db));
  app.use('/api/ai-parse', createAiParseRouter());

  // Optional static serving when frontend/dist exists (single-server production mode)
  const distPath = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get(/^(?!\/api\/|\/health$).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        name: 'CloudWise API',
        status: 'ok',
        endpoints: [
          'GET /health',
          'GET /api/config',
          'POST /api/estimate',
          'GET /api/scenarios',
          'POST /api/scenarios',
          'GET /api/scenarios/:id',
          'DELETE /api/scenarios/:id',
          'GET /api/scenarios/compare?a={id1}&b={id2}',
          'POST /api/ai-parse',
        ],
      });
    });
  }

  // 404 handler for unknown API endpoints
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Malformed JSON error handler
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('[CloudWise Error]', err.message);
    res.status(500).json({
      error: 'An unexpected server error occurred. Please try again.',
    });
  });

  return app;
}

module.exports = { createApp };
