const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'bcbuzz_connect',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  },

  valkey: {
    host: process.env.VALKEY_HOST || 'localhost',
    port: parseInt(process.env.VALKEY_PORT || '6379', 10),
    password: process.env.VALKEY_PASSWORD || undefined,
    db: parseInt(process.env.VALKEY_DB || '0', 10),
    keyPrefix: process.env.VALKEY_KEY_PREFIX || 'bcbuzz:',
    cacheTtl: parseInt(process.env.VALKEY_CACHE_TTL || '300', 10),
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-only-change-this-secret-in-env',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  meetings: {
    defaultProvider: process.env.DEFAULT_MEETING_PROVIDER || 'mock',
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      refreshToken: process.env.GOOGLE_REFRESH_TOKEN || '',
    },
    zoom: {
      accountId: process.env.ZOOM_ACCOUNT_ID || '',
      clientId: process.env.ZOOM_CLIENT_ID || '',
      clientSecret: process.env.ZOOM_CLIENT_SECRET || '',
    },
    teams: {
      tenantId: process.env.TEAMS_TENANT_ID || '',
      clientId: process.env.TEAMS_CLIENT_ID || '',
      clientSecret: process.env.TEAMS_CLIENT_SECRET || '',
      organizerUserId: process.env.TEAMS_ORGANIZER_USER_ID || '',
    },
  },

  email: {
    mode: process.env.EMAIL_MODE || 'log',
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'BCBUZZ Connect <no-reply@bcbuzzconnect.local>',
  },
};

module.exports = env;
