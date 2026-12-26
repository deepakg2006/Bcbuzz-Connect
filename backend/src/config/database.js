const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  user: env.db.user,
  password: env.db.password,
  ssl: env.db.ssl,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[PostgreSQL] Unexpected idle client error:', err.message);
});

async function query(text, params) {
  return pool.query(text, params);
}

async function getClient() {
  return pool.connect();
}

async function checkConnection() {
  try {
    const res = await pool.query('SELECT NOW() AS now, current_database() AS database');
    return { ok: true, database: res.rows[0].database, timestamp: res.rows[0].now };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  getClient,
  checkConnection,
  closePool,
};
