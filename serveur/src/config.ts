import 'dotenv/config';
import path from 'node:path';

export type Config = {
  port: number;
  schoolSlug: string;
  schoolName: string;
  publicUrl: string;
  databaseUrl: string;
  filesDir: string;
  mediaSigningSecret: string;
  mediaUrlTtlSeconds: number;
  appSessionTtlDays: number;
  staffSessionTtlHours: number;
  cookieSecure: boolean;
  corsOrigins: string[];
  runMigrations: boolean;
  seedDemo: boolean;
  demoPassword: string;
  timezone: string;
  nodeEnv: string;
};

export function getConfig(): Config {
  const env = process.env;
  const nodeEnv = env.NODE_ENV ?? 'development';
  let secret = env.MEDIA_SIGNING_SECRET ?? '';
  if (!secret) {
    if (nodeEnv === 'production') {
      throw new Error('MEDIA_SIGNING_SECRET est requis en production');
    }
    secret = 'dev-only-insecure-secret';
  }
  return {
    port: Number(env.PORT ?? 3000),
    schoolSlug: env.SCHOOL_SLUG ?? 'greenwood',
    schoolName: env.SCHOOL_NAME ?? 'Greenwood School',
    publicUrl: (env.PUBLIC_URL ?? `http://localhost:${env.PORT ?? 3000}`).replace(/\/+$/, ''),
    databaseUrl:
      env.DATABASE_URL ?? 'postgres://gws:gws-local-dev@127.0.0.1:5433/gws',
    filesDir: path.resolve(env.FILES_DIR ?? path.join(process.cwd(), 'data', 'files')),
    mediaSigningSecret: secret,
    mediaUrlTtlSeconds: clampInt(env.MEDIA_URL_TTL_SECONDS, 1080, 900, 1200),
    appSessionTtlDays: clampInt(env.APP_SESSION_TTL_DAYS, 30, 1, 365),
    staffSessionTtlHours: clampInt(env.STAFF_SESSION_TTL_HOURS, 12, 1, 720),
    cookieSecure: env.COOKIE_SECURE === 'true',
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    runMigrations: env.RUN_MIGRATIONS !== 'false',
    seedDemo: env.SEED_DEMO === 'true',
    demoPassword: env.DEMO_PASSWORD || 'Demo1234!',
    timezone: env.SCHOOL_TIMEZONE ?? 'Africa/Casablanca',
    nodeEnv,
  };
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const value = Number(raw ?? fallback);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}
