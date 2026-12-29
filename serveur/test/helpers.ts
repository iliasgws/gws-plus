import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import pg from 'pg';
import { closePool, getPool } from '../src/db.js';
import { runMigrations } from '../src/migrate.js';
import { seedDemo } from '../src/seed.js';

export const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgres://gws:gws-local-dev@127.0.0.1:5433/gws_test';

let envConfigured = false;

export function configureTestEnv(): void {
  if (envConfigured) return;
  envConfigured = true;
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = TEST_DB_URL;
  process.env.MEDIA_SIGNING_SECRET = 'test-media-secret-not-a-real-secret';
  process.env.PUBLIC_URL = 'http://localhost:3000';
  process.env.SCHOOL_SLUG = 'greenwood';
  process.env.SCHOOL_TIMEZONE = 'Africa/Casablanca';
  process.env.FILES_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'gws-serveur-test-'));
  process.env.SEED_DEMO = 'false';
  process.env.RUN_MIGRATIONS = 'false';
  process.env.DEMO_PASSWORD = 'Demo1234!';
  process.env.MEDIA_URL_TTL_SECONDS = '1080';
}

async function ensureDatabase(urlString: string): Promise<void> {
  const url = new URL(urlString);
  const dbName = decodeURIComponent(url.pathname.replace(/^\//, '')) || 'gws_test';
  const client = new pg.Client({ connectionString: urlString });
  try {
    await client.connect();
    await client.end();
    return;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== '3D000') throw error;
  }
  const adminUrl = new URL(urlString);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (exists.rowCount === 0) {
      const safeName = dbName.replace(/"/g, '""');
      await admin.query(`CREATE DATABASE "${safeName}"`);
    }
  } finally {
    await admin.end();
  }
}

export async function prepareTestDatabase(): Promise<void> {
  configureTestEnv();
  await ensureDatabase(TEST_DB_URL);
  const pool = getPool();
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await runMigrations(pool);
  const filesDir = process.env.FILES_DIR as string;
  fs.rmSync(filesDir, { recursive: true, force: true });
  fs.mkdirSync(filesDir, { recursive: true });
  await seedDemo();
}

export async function teardownTestDatabase(): Promise<void> {
  await closePool();
  const filesDir = process.env.FILES_DIR;
  if (filesDir && fs.existsSync(filesDir)) {
    fs.rmSync(filesDir, { recursive: true, force: true });
  }
}

export function mediaPathFromUrl(url: string): string {
  const parsed = new URL(url);
  return parsed.pathname;
}
