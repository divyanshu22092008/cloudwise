const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const { createDatabase } = require('./db');
const { createApp } = require('./app');

const app = require('express')();
let databasePromise;
let database;

app.use((req, res, next) => {
  if (!databasePromise) {
    databasePromise = createDatabase().then((db) => {
      database = db;
      console.log(`Database mode: ${db.mode}`);
      return createApp(db);
    });
  }

  databasePromise.then(
    (handler) => handler(req, res, next),
    (err) => {
      console.error('Failed to initialize CloudWise API:', err);
      res.status(500).json({
        error: 'The API could not initialize. Check the backend runtime logs and database configuration.',
      });
    }
  );
});

if (process.env.VERCEL !== '1') {
  const PORT = Number(process.env.PORT || 5000);
  const server = app.listen(PORT, () => {
    console.log(`CloudWise API server listening on http://localhost:${PORT}`);
    console.log(`Health endpoint: http://localhost:${PORT}/health`);
  });

  async function shutdown() {
    console.log('Shutting down CloudWise server...');
    server.close(async () => {
      if (database) await database.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = app;
