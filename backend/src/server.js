const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const { createDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 5000);

async function start() {
  const db = await createDatabase();
  const app = createApp(db);

  const server = app.listen(PORT, () => {
    console.log(`CloudWise API server listening on http://localhost:${PORT}`);
    console.log(`Database mode: ${db.mode}`);
    console.log(`Health endpoint: http://localhost:${PORT}/health`);
  });

  async function shutdown() {
    console.log('Shutting down CloudWise server...');
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start CloudWise server:', err);
  process.exit(1);
});
