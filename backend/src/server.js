const app = require('./app');
const env = require('./config/env');
const { checkConnection, closePool } = require('./config/database');
const { connectValkey, closeValkey } = require('./config/valkey');

async function startServer() {
  const dbStatus = await checkConnection();
  if (dbStatus.ok) {
    console.log(`[PostgreSQL] Connected to database "${dbStatus.database}"`);
  } else {
    console.warn(`[PostgreSQL] Not connected (${dbStatus.error}). Check DB_* settings in backend/.env and ensure PostgreSQL is running.`);
  }

  await connectValkey();

  const server = app.listen(env.port, () => {
    console.log(`[Server] BCBUZZ Connect API listening on http://localhost:${env.port}`);
    console.log(`[Server] Base API URL: http://localhost:${env.port}/api`);
    console.log(`[Server] Allowed frontend origin: ${env.frontendUrl}`);
  });

  const shutdown = async () => {
    console.log('\n[Server] Shutting down gracefully...');
    server.close(async () => {
      await closeValkey();
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
