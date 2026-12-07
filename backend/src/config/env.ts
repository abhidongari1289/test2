import 'dotenv/config';

/**
 * The one place required configuration is read and validated.
 * A missing or invalid value stops the app at startup (fail closed): there are
 * no literal fallbacks for secrets, database credentials or URLs.
 */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`${name} is not set: refusing to start`);
  }
  return value.trim();
}

function optionalInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} must be a non-negative integer`);
  return n;
}

/** Every entry must be an exact scheme://host[:port]; wildcards, regexes and "null" are refused. */
function parseOrigins(raw: string): string[] {
  const origins = raw.split(',').map((o) => o.trim()).filter(Boolean);
  if (origins.length === 0) throw new Error('CORS_ORIGINS must list at least one origin');
  for (const origin of origins) {
    let url: URL;
    try {
      url = new URL(origin);
    } catch {
      throw new Error(`CORS_ORIGINS entry is not a valid origin: ${origin}`);
    }
    const exact = `${url.protocol}//${url.host}`;
    if (!['http:', 'https:'].includes(url.protocol) || exact !== origin || origin.includes('*')) {
      throw new Error(`CORS_ORIGINS entry must be an exact scheme://host[:port]: ${origin}`);
    }
  }
  return origins;
}

const jwtSecret = requireEnv('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters');
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

export const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: optionalInt('PORT', 3000),
  // Number of reverse-proxy hops to trust for the client IP (0 = ignore X-Forwarded-For).
  trustProxyHops: optionalInt('TRUST_PROXY_HOPS', 0),
  corsOrigins: parseOrigins(requireEnv('CORS_ORIGINS')),
  db: {
    host: requireEnv('DB_HOST'),
    port: optionalInt('DB_PORT', 5432),
    username: requireEnv('DB_USER'),
    password: requireEnv('DB_PASSWORD'),
    database: requireEnv('DB_NAME'),
  },
  jwt: {
    secret: jwtSecret,
    expiresInSeconds: optionalInt('JWT_EXPIRES_IN_SECONDS', 3600),
  },
  mail: {
    host: requireEnv('SMTP_HOST'),
    port: optionalInt('SMTP_PORT', 587),
    user: process.env.SMTP_USER ?? '',
    password: process.env.SMTP_PASSWORD ?? '',
    from: requireEnv('MAIL_FROM'),
  },
  resetCode: {
    ttlMinutes: optionalInt('RESET_CODE_TTL_MINUTES', 15),
    maxAttempts: 5,
  },
} as const;

export const AUTH_COOKIE = 'auth_session';
