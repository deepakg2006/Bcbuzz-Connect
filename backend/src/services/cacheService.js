const { getValkeyClient, isValkeyReady } = require('../config/valkey');
const env = require('../config/env');

async function get(key) {
  if (!isValkeyReady()) return null;
  try {
    const raw = await getValkeyClient().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn(`[Cache] GET failed for ${key}:`, err.message);
    return null;
  }
}

async function set(key, value, ttlSeconds = env.valkey.cacheTtl) {
  if (!isValkeyReady()) return false;
  try {
    await getValkeyClient().set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (err) {
    console.warn(`[Cache] SET failed for ${key}:`, err.message);
    return false;
  }
}

async function del(key) {
  if (!isValkeyReady()) return false;
  try {
    await getValkeyClient().del(key);
    return true;
  } catch (err) {
    console.warn(`[Cache] DEL failed for ${key}:`, err.message);
    return false;
  }
}

async function delByPattern(pattern) {
  if (!isValkeyReady()) return 0;
  try {
    const client = getValkeyClient();
    const prefix = env.valkey.keyPrefix || '';
    const fullPattern = `${prefix}${pattern}`;
    let cursor = '0';
    let removed = 0;

    do {
      const [nextCursor, keys] = await client.scan(cursor, 'MATCH', fullPattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        // Strip prefix because iovalkey automatically prepends keyPrefix on commands
        const stripped = prefix
          ? keys.map((k) => (k.startsWith(prefix) ? k.slice(prefix.length) : k))
          : keys;
        removed += await client.del(...stripped);
      }
    } while (cursor !== '0');

    return removed;
  } catch (err) {
    console.warn(`[Cache] Pattern DEL failed for ${pattern}:`, err.message);
    return 0;
  }
}

async function invalidateProductsCache() {
  await delByPattern('products:*');
}

async function invalidateAvailabilityCache(hostId) {
  if (hostId) {
    await delByPattern(`availability:${hostId}:*`);
  } else {
    await delByPattern('availability:*');
  }
}

module.exports = {
  get,
  set,
  del,
  delByPattern,
  invalidateProductsCache,
  invalidateAvailabilityCache,
};
