// One tiny interface over two Postgres backends:
//  - DATABASE_URL set  -> real Postgres (Neon on Vercel) through `pg`
//  - otherwise         -> PGlite (real Postgres compiled to WASM) in ./.data, for local use and tests
import crypto from 'node:crypto';
const g = globalThis;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY, username TEXT NOT NULL, username_norm TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', daily_limit INT NOT NULL DEFAULT 100,
  enabled BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS tokens(
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE, tail TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_used_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS keys(
  id SERIAL PRIMARY KEY, gmail TEXT NOT NULL, gmail_norm TEXT NOT NULL, label TEXT NOT NULL DEFAULT '',
  owner_user_id INT REFERENCES users(id) ON DELETE SET NULL, secret TEXT NOT NULL, key_hash TEXT NOT NULL UNIQUE,
  tail TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'ok', enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_used_at TIMESTAMPTZ, busy_until TIMESTAMPTZ, busy_by TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS models(
  name TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'text', rpd INT NOT NULL DEFAULT 0, rpm INT NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE, dead_until TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS key_models(
  key_id INT NOT NULL REFERENCES keys(id) ON DELETE CASCADE, model TEXT NOT NULL,
  cooldown_until TIMESTAMPTZ, reason TEXT, PRIMARY KEY(key_id, model));
CREATE TABLE IF NOT EXISTS leases(
  id TEXT PRIMARY KEY, key_id INT NOT NULL REFERENCES keys(id) ON DELETE CASCADE, model TEXT NOT NULL,
  user_id INT NOT NULL, token_id INT, expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS usage(
  id BIGSERIAL PRIMARY KEY, ts TIMESTAMPTZ NOT NULL DEFAULT now(), user_id INT, token_id INT, key_id INT, model TEXT,
  outcome TEXT NOT NULL, prompt_tokens INT NOT NULL DEFAULT 0, output_tokens INT NOT NULL DEFAULT 0,
  total_tokens INT NOT NULL DEFAULT 0, ms INT NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS usage_user_ts ON usage(user_id, ts);
CREATE INDEX IF NOT EXISTS usage_key_model_ts ON usage(key_id, model, ts);
CREATE TABLE IF NOT EXISTS events(id BIGSERIAL PRIMARY KEY, ts TIMESTAMPTZ NOT NULL DEFAULT now(), kind TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '');
ALTER TABLE keys ADD COLUMN IF NOT EXISTS shared BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rpm_limit INT NOT NULL DEFAULT 30;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_ver INT NOT NULL DEFAULT 0;
ALTER TABLE keys DROP CONSTRAINT IF EXISTS keys_gmail_norm_key;
ALTER TABLE keys ADD COLUMN IF NOT EXISTS fail_streak INT NOT NULL DEFAULT 0;
ALTER TABLE usage ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'pool';
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS paused_reason TEXT;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS daily_limit INT NOT NULL DEFAULT 0;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS rpm_limit INT NOT NULL DEFAULT 0;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS kinds TEXT NOT NULL DEFAULT '';
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS max_output INT NOT NULL DEFAULT 0;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS allowed_ips TEXT NOT NULL DEFAULT '';
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS guard_ips INT NOT NULL DEFAULT 0;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS last_ip TEXT;
CREATE TABLE IF NOT EXISTS token_ips(token_id INT NOT NULL REFERENCES tokens(id) ON DELETE CASCADE, day DATE NOT NULL, ip TEXT NOT NULL, n INT NOT NULL DEFAULT 1, PRIMARY KEY(token_id, day, ip));
CREATE TABLE IF NOT EXISTS login_attempts(id BIGSERIAL PRIMARY KEY, ip TEXT NOT NULL, ts TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS providers(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, style TEXT NOT NULL DEFAULT 'openai', base_url TEXT NOT NULL, keyless BOOLEAN NOT NULL DEFAULT FALSE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE, custom BOOLEAN NOT NULL DEFAULT FALSE, signup TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
ALTER TABLE keys ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'gemini';
ALTER TABLE models ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'gemini';
ALTER TABLE models ADD COLUMN IF NOT EXISTS upstream TEXT;
ALTER TABLE models ADD COLUMN IF NOT EXISTS score REAL;
ALTER TABLE models ADD COLUMN IF NOT EXISTS caps TEXT NOT NULL DEFAULT '';
ALTER TABLE models ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS uploads(
  id TEXT PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, key_id INT REFERENCES keys(id) ON DELETE CASCADE,
  url TEXT NOT NULL, mime TEXT NOT NULL, size BIGINT NOT NULL, received BIGINT NOT NULL DEFAULT 0, name TEXT NOT NULL DEFAULT '',
  file_name TEXT, file_uri TEXT, state TEXT NOT NULL DEFAULT 'uploading', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS usage_token_ts ON usage(token_id, ts);
CREATE TABLE IF NOT EXISTS projects(id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, person TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS projects_user_name ON projects(user_id, lower(name));
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS project_id INT REFERENCES projects(id) ON DELETE SET NULL;
ALTER TABLE tokens ADD COLUMN IF NOT EXISTS providers TEXT NOT NULL DEFAULT '';
ALTER TABLE providers ADD COLUMN IF NOT EXISTS rpd INT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS rpm INT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS tpd INT;
ALTER TABLE providers ADD COLUMN IF NOT EXISTS limit_per TEXT NOT NULL DEFAULT 'model';
ALTER TABLE providers ADD COLUMN IF NOT EXISTS limits_custom BOOLEAN NOT NULL DEFAULT FALSE;
INSERT INTO projects(user_id, name, person) SELECT DISTINCT ON (t.user_id, lower(t.name)) t.user_id, t.name, u.username FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.project_id IS NULL AND NOT EXISTS (SELECT 1 FROM projects p WHERE p.user_id = t.user_id AND lower(p.name) = lower(t.name)) ORDER BY t.user_id, lower(t.name), t.id;
UPDATE tokens t SET project_id = p.id FROM projects p WHERE t.project_id IS NULL AND p.user_id = t.user_id AND lower(p.name) = lower(t.name)
`;

async function open() {
  let impl;
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, ssl: process.env.DATABASE_URL.includes('localhost') ? undefined : { rejectUnauthorized: true } });
    impl = {
      async query(sql, params = []) { const r = await pool.query(sql, params); return r.rows; },
      async exec(sql) { await pool.query(sql); },
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query('BEGIN');
          const out = await fn({ query: async (s, p = []) => (await c.query(s, p)).rows });
          await c.query('COMMIT');
          return out;
        } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
      },
    };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const dir = process.env.PGLITE_DIR || './.data/pg';
    const db = await PGlite.create(dir === 'memory' ? undefined : dir);
    impl = {
      async query(sql, params = []) { const r = await db.query(sql, params); return r.rows; },
      async exec(sql) { await db.exec(sql); },
      async tx(fn) { return db.transaction(async (t) => fn({ query: async (s, p = []) => (await t.query(s, p)).rows })); },
    };
  }
  await migrate(impl);
  return impl;
}

// Serverless: many cold starts can begin at once. Fast path: if the stored schema version matches, do nothing
// (no locks). Otherwise one instance takes an advisory lock and applies the schema; the others wait, re-check, skip.
const VERSION = crypto.createHash('sha256').update(SCHEMA).digest('hex').slice(0, 16);
async function migrate(impl) {
  const current = async (qq) => { try { const r = await qq('SELECT v FROM hub_meta WHERE k = $1', ['schema:' + VERSION]); return r[0] && r[0].v; } catch { return null; } };
  if ((await current(impl.query)) === VERSION) return;
  await impl.tx(async (t) => {
    if (process.env.DATABASE_URL) await t.query('SELECT pg_advisory_xact_lock(727274001)');
    await t.query('CREATE TABLE IF NOT EXISTS hub_meta(k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    if ((await current(t.query)) === VERSION) return;
    for (const stmt of SCHEMA.split(';').map((x) => x.trim()).filter(Boolean)) await t.query(stmt);
    await t.query('INSERT INTO hub_meta(k, v) VALUES($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v', ['schema:' + VERSION, VERSION]);
  });
}

export function db() {
  // a failed start (e.g. a brief database hiccup) is not cached: the next request tries again
  if (!g.__hubDb) g.__hubDb = open().catch((e) => { g.__hubDb = null; throw e; });
  return g.__hubDb;
}
export async function q(sql, params) { return (await db()).query(sql, params); }
export async function tx(fn) { return (await db()).tx(fn); }
