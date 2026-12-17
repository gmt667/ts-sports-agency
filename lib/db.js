import { neon } from '@neondatabase/serverless';
import { migrateAndSeed } from './seed';

let remote, pool;

function connString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_URL_NON_POOLING || '';
}

/** Runs one SQL statement and returns the rows. Uses a local Postgres in development and Neon on Vercel. */
export async function raw(text, params = []) {
  const url = connString();
  if (!url) throw new Error('DATABASE_URL is not set. Connect a Neon database in Vercel (Storage tab).');
  if (/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
    if (!pool) { const { Pool } = require('pg'); pool = new Pool({ connectionString: url, max: 4 }); }
    return (await pool.query(text, params)).rows;
  }
  remote ||= neon(url);
  return remote(text, params);
}

/** Query helper. The first call on a fresh server creates the tables and the starter content. */
export async function q(text, params = []) {
  globalThis.__tsReady ||= migrateAndSeed(raw).catch((e) => { globalThis.__tsReady = null; throw e; });
  await globalThis.__tsReady;
  return raw(text, params);
}

export async function one(text, params = []) { return (await q(text, params))[0] || null; }
