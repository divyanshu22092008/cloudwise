const path = require('path');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env')
});

require('dotenv').config();

const { createDatabase } = require('./db');
const { createApp } = require('./app');

const app = require('express')();

let databasePromise;
let database;

app.use((req, res, next) => {
  if (!databasePromise) {
    databasePromise = createDatabase()
      .then((db) => {
        database = db;

        console.log(`Database mode: ${db.mode}`);

        return createApp(db);
      })
      .catch((error) => {
        databasePromise = undefined;
        throw error;
      });
  }

  databasePromise.then(
    (handler) => handler(req, res, next),

    (error) => {
      console.error(
        'Failed to initialize CloudWise API:',
        error
      );

      if (!res.headersSent) {
        res.status(500).json({
          error:
            'The API could not initialize. Check backend logs and database configuration.'
        });
      }
    }
  );
});

if (process.env.VERCEL !== '1') {
  const PORT = Number(process.env.PORT || 5000);

  const server = app.listen(PORT, () => {
    console.log(
      `CloudWise API server listening on http://localhost:${PORT}`
    );

    console.log(
      `Health endpoint: http://localhost:${PORT}/health`
    );
  });

  async function shutdown() {
    console.log('Shutting down CloudWise server...');

    server.close(async () => {
      try {
        if (database && typeof database.close === 'function') {
          await database.close();
        }
      } catch (error) {
        console.error('Database shutdown error:', error);
      } finally {
        process.exit(0);
      }
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = app;