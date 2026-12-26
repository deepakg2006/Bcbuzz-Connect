const Valkey = require('iovalkey');
const env = require('./env');

let client = null;
let isConnected = false;
let hasLoggedOffline = false;

function getValkeyClient() {
  if (client) return client;

  client = new Valkey({
    host: env.valkey.host,
    port: env.valkey.port,
    password: env.valkey.password,
    db: env.valkey.db,
    keyPrefix: env.valkey.keyPrefix,
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 3) {
        return null; // Stop aggressive retries; app continues gracefully without cache
      }
      return Math.min(times * 500, 2000);
    },
  });

  client.on('connect', () => {
    isConnected = true;
    hasLoggedOffline = false;
    console.log(`[Valkey] Connected to ${env.valkey.host}:${env.valkey.port}`);
  });

  client.on('ready', () => {
    isConnected = true;
  });

  client.on('error', (err) => {
    isConnected = false;
    if (!hasLoggedOffline) {
      console.warn(`[Valkey] Unavailable (${err.message}). Continuing without cache.`);
      hasLoggedOffline = true;
    }
  });

  client.on('close', () => {
    isConnected = false;
  });

  return client;
}

async function connectValkey() {
  const vk = getValkeyClient();
  try {
    if (vk.status === 'wait') {
      await vk.connect();
    }
    const pong = await vk.ping();
    isConnected = pong === 'PONG';
    return { ok: isConnected };
  } catch (err) {
    isConnected = false;
    if (!hasLoggedOffline) {
      console.warn(`[Valkey] Could not connect at startup (${err.message}). Cache fallback active.`);
      hasLoggedOffline = true;
    }
    return { ok: false, error: err.message };
  }
}

function isValkeyReady() {
  return Boolean(client && isConnected && client.status === 'ready');
}

async function checkValkey() {
  if (!client || client.status !== 'ready') {
    return { ok: false, error: 'Valkey is not connected' };
  }
  try {
    const pong = await client.ping();
    return { ok: pong === 'PONG' };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function closeValkey() {
  if (client) {
    try {
      await client.quit();
    } catch {
      client.disconnect();
    }
    client = null;
    isConnected = false;
  }
}

module.exports = {
  getValkeyClient,
  connectValkey,
  isValkeyReady,
  checkValkey,
  closeValkey,
};
