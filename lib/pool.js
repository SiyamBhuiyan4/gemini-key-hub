import crypto from 'node:crypto';
import { q, tx } from './db.js';
import { encrypt, decrypt, sha256, hashPassword } from './crypto.js';
import { modelList, KEY_RE, normalizeGmail, secondsToMidnight, tinyBody, methodFor, callGemini, classify, uploadMarker, listFileNames, deleteFile, listModels } from './gemini.js';
import { PROVIDERS, CATALOG, GEMINI_INFO, LIMITS, FREE, geminiLimit, CATALOG_VERSION, bodyNeeds, canServe, callModel, classifyFor, tinyGeminiBody } from './providers.js';

export class HubError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}
const PT = `(now() AT TIME ZONE 'America/Los_Angeles')::date`;
const DAY_PT = (c) => `(${c} AT TIME ZONE 'America/Los_Angeles')::date = ${PT}`;
const DAY_BD = (c) => `(${c} AT TIME ZONE 'Asia/Dhaka')::date = (now() AT TIME ZONE 'Asia/Dhaka')::date`;
const iso = (d) => (d ? new Date(d).toISOString() : null);

export async function logEvent(kind, detail = '') {
  await q('INSERT INTO events(kind, detail) VALUES($1,$2)', [kind, String(detail).slice(0, 300)]);
}

let booted = null;
export function bootstrap() {
  if (!booted) booted = (async () => {
    const [{ n }] = await q('SELECT count(*)::int AS n FROM users');
    const u = process.env.ADMIN_USERNAME, p = process.env.ADMIN_PASSWORD;
    if (n === 0 && u && p) {
      if (p.length < 8) throw new Error('ADMIN_PASSWORD too short');
      await q(`INSERT INTO users(username, username_norm, pass_hash, role, daily_limit) VALUES($1,$2,$3,'admin',1000000) ON CONFLICT DO NOTHING`, [u, u.toLowerCase(), hashPassword(p)]);
    }
    const [{ m }] = await q('SELECT count(*)::int AS m FROM models');
    if (m === 0) {
      for (const [name, kind] of [['gemini-3.1-flash-lite', 'text'], ['gemini-3.5-flash-lite', 'text'], ['gemini-flash-latest', 'text'], ['gemini-2.5-flash-preview-tts', 'tts']])
        await q('INSERT INTO models(name, kind) VALUES($1,$2) ON CONFLICT DO NOTHING', [name, kind]);
    }
    await seedCatalog();
  })().catch((e) => { booted = null; throw e; });
  return booted;
}

// The built-in providers and their models. Runs only when the catalog in providers.js changed (one row in hub_meta).
// The admin's own choices stay: a provider or model they switched off stays off.
async function seedCatalog() {
  const [cur] = await q("SELECT v FROM hub_meta WHERE k='catalog'").catch(() => []);
  if (cur && cur.v === CATALOG_VERSION) return;
  const off = String(process.env.DEFAULT_OFF_PROVIDERS || '').split(',').map((x) => x.trim());
  for (const p of PROVIDERS)
    await q(`INSERT INTO providers(id, name, style, base_url, keyless, signup, note, enabled) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
             ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, style=EXCLUDED.style, base_url=EXCLUDED.base_url, keyless=EXCLUDED.keyless, signup=EXCLUDED.signup, note=EXCLUDED.note`,
      [p.id, p.name, p.style, p.base_url, p.keyless, p.signup, p.note, !off.includes(p.id)]);
  for (const [id, L] of Object.entries(LIMITS))
    await q('UPDATE providers SET rpd=$2, rpm=$3, tpd=$4, limit_per=$5 WHERE id=$1 AND NOT limits_custom', [id, L.rpd ?? null, L.rpm ?? null, L.tpd ?? null, L.per]);
  for (const [name, provider, upstream, score, caps, label] of CATALOG)
    await q(`INSERT INTO models(name, kind, provider, upstream, score, caps, label, enabled) VALUES($1,'text',$2,$3,$4,$5,$6,TRUE)
             ON CONFLICT (name) DO UPDATE SET provider=EXCLUDED.provider, upstream=EXCLUDED.upstream, score=EXCLUDED.score, caps=EXCLUDED.caps, label=EXCLUDED.label`,
      [name, provider, upstream, score, caps, label]);
  for (const [name, [score, label]] of Object.entries(GEMINI_INFO))
    await q(`UPDATE models SET score=$2, label=$3, caps='text,image,video,audio' WHERE name=$1 AND provider='gemini'`, [name, score, label]);
  // providers that need no key get one stand-in key row, so the normal key picking, cooldowns and logs work for them too
  for (const p of PROVIDERS.filter((x) => x.keyless))
    await q(`INSERT INTO keys(gmail, gmail_norm, label, secret, key_hash, tail, provider) VALUES('', '', 'No key needed', $1, $2, '', $3) ON CONFLICT (key_hash) DO NOTHING`,
      [encrypt(''), sha256('keyless:' + p.id), p.id]);
  await q("INSERT INTO hub_meta(k, v) VALUES('catalog', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v", [CATALOG_VERSION]);
}

/* ---------- outcomes ---------- */
export async function applyOutcome(keyId, model, outcome, retry, limit = 0) {
  if (limit > 0 && outcome === 'quota_day') { const r = await q('UPDATE models SET rpd=$1 WHERE name=$2 AND rpd=0 RETURNING name', [limit, model]); if (r.length) await logEvent('limit_learned', `${model}: ${limit} requests/day`); }
  if (limit > 0 && outcome === 'quota_minute') await q('UPDATE models SET rpm=$1 WHERE name=$2 AND rpm=0', [limit, model]);
  if (outcome === 'overloaded') return; // model-wide and short-lived: the key stays usable, the caller moves to another model
  if (outcome === 'ok') { await q('DELETE FROM key_models WHERE key_id=$1 AND model=$2', [keyId, model]); await q('UPDATE keys SET fail_streak=0 WHERE id=$1 AND fail_streak<>0', [keyId]); return; }
  if (outcome === 'error') {
    // server/network errors: short pause; after 3 in a row the key rests 10 minutes for that model
    const [k] = await q('UPDATE keys SET fail_streak = fail_streak + 1 WHERE id=$1 RETURNING fail_streak', [keyId]);
    retry = k && k.fail_streak >= 3 ? 600 : retry || 30;
  }
  if (['quota_day', 'quota_minute', 'quota', 'error'].includes(outcome)) {
    await q(`INSERT INTO key_models(key_id, model, cooldown_until, reason) VALUES($1,$2, now() + make_interval(secs => $3::float8), $4)
             ON CONFLICT (key_id, model) DO UPDATE SET cooldown_until = EXCLUDED.cooldown_until, reason = EXCLUDED.reason`, [keyId, model, retry || 65, outcome]);
    if (outcome !== 'error') await logEvent(outcome, `key ${keyId} · ${model}`);
  } else if (outcome === 'invalid_key') {
    await q(`UPDATE keys SET status='rejected' WHERE id=$1`, [keyId]);
    await logEvent('key_rejected', `key ${keyId}`);
  } else if (outcome === 'model_missing') {
    await q(`UPDATE models SET dead_until = now() + interval '24 hours' WHERE name=$1`, [model]);
    await logEvent('model_missing', model);
  }
}

/* ---------- picking a key (least recently used; one caller per key at a time) ---------- */
// scope 'own'  = only keys this user contributed (their own wallet, not counted against the pool limit)
// scope 'pool' = shared keys (admin keys + keys contributors chose to share)
// avoidKeyId   = the key this user used last time, so a repeat caller moves on to a different key when possible
export async function pickKey(model, by, ttlSec, { userId = null, scope = 'pool', avoidKeyId = null, pinKeyId = null } = {}) {
  const rows = await q(`
    UPDATE keys SET last_used_at = now(), busy_until = now() + make_interval(secs => $3::float8), busy_by = $2
    WHERE id = (
      SELECT k.id FROM keys k JOIN models m ON m.name = $1 AND m.provider = k.provider
      WHERE k.enabled AND k.status = 'ok' AND m.enabled AND (m.dead_until IS NULL OR m.dead_until < now())
        AND (CASE WHEN $4::text = 'own' THEN k.owner_user_id = $5::int WHEN $4::text = 'any' THEN true ELSE k.shared END)
        AND ($7::int IS NULL OR k.id = $7::int)
        AND (k.busy_until IS NULL OR k.busy_until < now())
        AND NOT EXISTS (SELECT 1 FROM key_models km WHERE km.key_id = k.id AND km.model = $1 AND km.cooldown_until > now())
        AND (m.rpd = 0 OR (SELECT count(*) FROM usage u WHERE u.key_id = k.id AND u.model = $1 AND u.outcome = 'ok' AND ${DAY_PT('u.ts')}) < m.rpd)
      ORDER BY COALESCE(k.id = $6::int, false) ASC, k.last_used_at ASC NULLS FIRST, k.id
      LIMIT 1 FOR UPDATE SKIP LOCKED)
    RETURNING *`, [model, by, ttlSec, scope, userId, avoidKeyId, pinKeyId]);
  return rows[0] || null;
}

async function freeKey(keyId) { await q('UPDATE keys SET busy_until = NULL, busy_by = NULL WHERE id=$1', [keyId]); }

export async function nextAvailable(model) {
  const rows = await q(`
    SELECT LEAST(
      COALESCE((SELECT cooldown_until FROM key_models km WHERE km.key_id = k.id AND km.model = $1 AND km.cooldown_until > now()), 'infinity'),
      COALESCE(CASE WHEN k.busy_until > now() THEN k.busy_until END, 'infinity')) AS t
    FROM keys k WHERE k.enabled AND k.status='ok' AND k.provider = COALESCE((SELECT provider FROM models WHERE name=$1), 'gemini')`, [model]);
  const ts = rows.map((r) => r.t).filter((t) => t && new Date(t).getFullYear() < 3000).map((t) => new Date(t).getTime());
  return ts.length ? new Date(Math.min(...ts)).toISOString() : null;
}

// models a request can use now: switched on, provider switched on, and (other than Gemini) a working key for that provider
export async function usableModels() {
  return (await q(`SELECT m.name, m.kind, m.provider, COALESCE(p.style, 'gemini') AS style, p.base_url, m.upstream, m.caps, m.score, m.label
    FROM models m LEFT JOIN providers p ON p.id = m.provider
    WHERE m.enabled AND COALESCE(p.enabled, true) AND (m.dead_until IS NULL OR m.dead_until < now())
      AND (m.provider = 'gemini' OR EXISTS (SELECT 1 FROM keys k WHERE k.provider = m.provider AND k.enabled AND k.status = 'ok'))
    ORDER BY m.name`));
}

// pool requests today (Dhaka day). Requests on the user's own contributed keys are free and not counted.
export async function userDayCount(userId, source = 'pool') {
  const [r] = await q(`SELECT count(*)::int AS n FROM usage WHERE user_id=$1 AND outcome='ok' AND source=$2 AND ${DAY_BD('ts')}`, [userId, source]);
  return r.n;
}

/* ---------- proxy mode: the hub makes the Gemini call for the caller ---------- */
export async function generate({ user, tokenId, models, body, budgetMs = 52000, method = 'generateContent', auto = false, pinKeyId = null, rank = null }) {
  // Voice and audio/video work can take minutes: give it most of the 300 s the platform allows, and never run two
  // copies side by side (hedging) — a duplicate would burn scarce voice quota and double the wait.
  const heavy = JSON.stringify(body || {}).includes('"inlineData"') || /"responseModalities"\s*:\s*\[[^\]]*AUDIO/i.test(JSON.stringify((body || {}).generationConfig || {}));
  if (heavy) budgetMs = Math.max(budgetMs, 285000);
  // the sections (providers) this API key may use; null = all of them
  const [tk] = tokenId ? await q('SELECT * FROM tokens WHERE id=$1', [tokenId]) : [];
  const allowP = tk && tk.providers ? new Set(tk.providers.split(',').filter(Boolean)) : null;
  const usableNow = async () => (await usableModels()).filter((m) => !allowP || allowP.has(m.provider || 'gemini'));
  const usable = await usableNow();
  if (allowP && !usable.length) throw new HubError(503, `no model in this API key's sections (${[...allowP].join(', ')}) is working right now: try again shortly`);
  const names = usable.map((m) => m.name);
  const byName = new Map(usable.map((m) => [m.name, m]));
  // which models can take this request at all: video, files and tools need Gemini; pictures need a model that sees images;
  // a file uploaded to one Google project (pinKeyId) can only be read with that project's key
  const need = bodyNeeds(body, method);
  const fitsRow = (m) => canServe(m, need) && (!pinKeyId || m.provider === 'gemini');
  const fits = (n) => { const m = byName.get(n); return !!m && fitsRow(m); };
  let list = [...new Set(models)].filter((m) => names.includes(m));
  if (!list.length) {
    // A tool asked for a model this hub does not run (e.g. "gemini-2.5-pro" or "gpt-4o"): serve it with the hub's own
    // models of the same kind instead of failing. The answer says which model really replied (_hub.model / modelVersion).
    const asked = models.join(' ');
    const kind = /tts|speech|audio/i.test(asked) ? 'tts' : /embed/i.test(asked) ? 'embed' : 'text';
    list = usable.filter((m) => m.kind === kind).map((m) => m.name);
    if (!list.length && allowP && (await usableModels()).some((m) => m.kind === kind)) throw new HubError(403, `this API key's sections (${[...allowP].join(', ')}) have no ${kind} model`);
    if (!list.length) throw new HubError(400, `this hub has no ${kind} model switched on`, { available_models: names });
    auto = true;
  }
  if (!list.some(fits)) {
    const kind = byName.get(list[0]).kind;
    list = usable.filter((m) => m.kind === kind && fitsRow(m)).map((m) => m.name);
    if (!list.length && allowP && !allowP.has('gemini')) throw new HubError(403, `this API key's sections (${[...allowP].join(', ')}) cannot take video, audio, files or tools: allow the Gemini section on this key`);
    if (!list.length) throw new HubError(400, 'no model on this hub can take this request (video, audio, files and tools need a Gemini model)');
    auto = true;
  } else list = list.filter(fits);
  // Rules of this one API key (set by its owner on the Connect page): what it may do and how much.
  if (tk) {
    const kindOf = new Map(usable.map((m) => [m.name, m.kind]));
    const wanted = [...new Set(list.map((m) => kindOf.get(m)))];
    const allowed = String(tk.kinds || '').split(',').filter(Boolean);
    if (allowed.length && wanted.some((k) => !allowed.includes(k)))
      throw new HubError(403, `this API key may only be used for: ${allowed.join(', ')}`);
    if (tk.daily_limit > 0) {
      const [{ n }] = await q(`SELECT count(*)::int AS n FROM usage WHERE token_id=$1 AND outcome='ok' AND ${DAY_BD('ts')}`, [tk.id]);
      if (n >= tk.daily_limit) throw new HubError(429, `this API key's daily limit is used up (${n}/${tk.daily_limit})`, { resets_at: new Date(Date.now() + secondsToMidnight('Asia/Dhaka') * 1000).toISOString() });
    }
    if (tk.rpm_limit > 0) {
      const [{ n }] = await q(`SELECT count(*)::int AS n FROM usage WHERE token_id=$1 AND outcome='ok' AND ts > now() - interval '60 seconds'`, [tk.id]);
      if (n >= tk.rpm_limit) throw new HubError(429, `too many requests on this API key: at most ${tk.rpm_limit} per minute`);
    }
    if (tk.max_output > 0 && wanted.every((k) => k === 'text')) {
      body = { ...body, generationConfig: { ...(body.generationConfig || {}) } };
      const cur = body.generationConfig.maxOutputTokens;
      body.generationConfig.maxOutputTokens = cur > 0 ? Math.min(cur, tk.max_output) : tk.max_output;
    }
  }
  const isAdmin = user.role === 'admin';
  let used = isAdmin ? 0 : await userDayCount(user.id);
  let poolAllowed = isAdmin || used < user.daily_limit;
  const [{ n: ownKeys }] = await q(`SELECT count(*)::int AS n FROM keys WHERE owner_user_id=$1 AND enabled AND status='ok'`, [user.id]);
  const resetsAt = () => new Date(Date.now() + secondsToMidnight('Asia/Dhaka') * 1000).toISOString();
  const limitMsg = () => `daily limit reached (${used}/${user.daily_limit} pool requests)` + (ownKeys ? ' and your own keys are busy or used up' : '');
  if (!poolAllowed && !ownKeys) throw new HubError(429, limitMsg(), { resets_at: resetsAt() });
  if (!isAdmin && user.rpm_limit > 0) {
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM usage WHERE user_id=$1 AND outcome='ok' AND ts > now() - interval '60 seconds'`, [user.id]);
    if (n >= user.rpm_limit) throw new HubError(429, `too many requests: at most ${user.rpm_limit} per minute`, { resets_at: new Date(Date.now() + 60000).toISOString() });
  }
  const [last] = await q('SELECT key_id FROM usage WHERE user_id=$1 AND key_id IS NOT NULL ORDER BY id DESC LIMIT 1', [user.id]);
  const t0 = Date.now();
  let attempts = 0;
  // Try one model: walk through its free keys until one answers. Returns a response, or 'busy' (Google overloaded), or 'none'.
  const tryModel = async (model, cancel = null) => {
    const M = byName.get(model) || { name: model, style: 'gemini', provider: 'gemini' };
    while (attempts < 14 && Date.now() - t0 < budgetMs - 3000) {
      let source = 'own';
      let key = ownKeys ? await pickKey(model, `user:${user.username}`, 90, { userId: user.id, scope: 'own', pinKeyId }) : null;
      if (!key && poolAllowed) { source = 'pool'; key = await pickKey(model, `user:${user.username}`, 90, { userId: user.id, scope: pinKeyId ? 'any' : 'pool', avoidKeyId: last ? last.key_id : null, pinKeyId }); }
      if (!key) return 'none';
      attempts++;
      let res, cls;
      try {
        res = await callModel(M, decrypt(key.secret), body, Math.min(heavy ? 280000 : 45000, budgetMs - (Date.now() - t0)), method, cancel);
        cls = classifyFor(M, res);
      } finally { await freeKey(key.id); }
      if (cancel && cancel.aborted) return 'none'; // another model already answered: this call was cancelled, nothing to log
      const um = res.json && res.json.usageMetadata || {};
      const ok = cls.outcome === 'ok';
      await q(`INSERT INTO usage(user_id, token_id, key_id, model, outcome, prompt_tokens, output_tokens, total_tokens, ms, source) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [user.id, tokenId, key.id, model, cls.outcome, ok ? um.promptTokenCount || 0 : 0, ok ? um.candidatesTokenCount || 0 : 0, ok ? um.totalTokenCount || 0 : 0, res.ms, source]);
      await applyOutcome(key.id, model, cls.outcome, cls.retry, cls.limit);
      if (ok) {
        if (source === 'pool' && !isAdmin) used++;
        const out = res.json || {};
        out._hub = { model, key_tail: key.tail, source, attempts, tokens: um.totalTokenCount || 0,
          pool_used_today: isAdmin ? null : used, pool_limit: isAdmin ? null : user.daily_limit };
        return { status: 200, json: out };
      }
      // another provider refusing a translated request is not the caller's fault: move on to the next model
      if (cls.outcome === 'bad_request') return M.style === 'openai' ? 'none' : { status: 400, json: res.json || { error: { message: res.text } } };
      if (cls.outcome === 'overloaded') return 'busy';
    }
    return 'none';
  };
  // Fallback chain, all automatic: the asked models -> other models of the same kind -> spare models fetched from Google
  // -> wait for a key that frees up within a few seconds -> try busy models again with growing pauses. Callers only
  // see an error when nothing at all answered inside the time budget.
  const kinds = new Set(usable.filter((m) => list.includes(m.name)).map((m) => m.kind));
  const sameKind = () => usableNow().then((u) => u.filter((m) => kinds.has(m.kind) && fitsRow(m)).map((m) => m.name));
  // embeddings from different models do not mix (different vector spaces), so they only fall back across keys, never models
  const fixedModel = kinds.has('embed');
  let order = fixedModel ? [...list] : [...list, ...(await sameKind()).filter((n) => !list.includes(n))];
  order = await fastestFirst(order, auto ? 0 : list.length, byName, rank);
  let reserveTried = fixedModel, pause = 1500;
  const left = () => budgetMs - 3000 - (Date.now() - t0);
  const winner = new AbortController();
  while (left() > 0 && attempts < 14) {
    const busyNow = [];
    // Hedged walk: start the first model; if it has not answered after HEDGE_MS, start the next one alongside it.
    // The first good answer wins and the slower call is cancelled. A model that fails fast hands over at once.
    const running = new Set(); let idx = 0;
    const launch = () => { const m = order[idx++]; const p = tryModel(m, winner.signal).then((r) => ({ m, r })); running.add(p); p.finally(() => running.delete(p)); };
    if (order.length) launch();
    while (running.size) {
      const tick = idx < order.length && !fixedModel && !heavy && !kinds.has('tts') ? new Promise((r) => setTimeout(() => r('tick'), HEDGE_MS)) : null;
      const got = await Promise.race(tick ? [...running, tick] : [...running]);
      if (got === 'tick') { if (left() > 0) launch(); continue; }
      if (got.r && got.r.status) { winner.abort(); return got.r; }
      if (got.r === 'busy') busyNow.push(got.m);
      if (!running.size && idx < order.length && left() > 0) launch();
    }
    if (!reserveTried && (!allowP || allowP.has('gemini'))) {
      reserveTried = true;
      if (await addReserveModels([...kinds])) { const more = (await sameKind()).filter((n) => !order.includes(n)); if (more.length) { order = [...order, ...more]; continue; } }
    }
    // nothing answered: wait for whichever comes first, a key freeing up soon or a pause before retrying busy models
    const soon = (await Promise.all(order.map(nextAvailable))).filter(Boolean).map((t) => new Date(t) - Date.now()).filter((ms) => ms > 0 && ms < 25000).sort((x, y) => x - y)[0];
    if (!busyNow.length && soon === undefined) break;
    const wait = Math.min(busyNow.length ? pause : 25000, soon === undefined ? 25000 : soon + 300);
    if (wait > left()) break;
    await new Promise((r) => setTimeout(r, wait));
    pause = Math.min(pause * 2, 8000);
    if (!busyNow.length) order = order.filter((m) => m); // keys freed up: walk the chain again
  }
  const next = (await Promise.all(list.map(nextAvailable))).filter(Boolean).sort()[0] || null;
  if (!poolAllowed) throw new HubError(429, limitMsg(), { resets_at: resetsAt(), next_available_at: next });
  const alternatives = [];
  throw new HubError(503, 'no model could answer right now — every key, model and provider was tried; please send again in a minute', {
    next_available_at: next, retry_after_seconds: next ? Math.max(1, Math.ceil((new Date(next) - Date.now()) / 1000)) : null, alternatives,
  });
}

/* ---------- lease mode (admin scripts that call Google themselves) ---------- */
export async function lease({ user, tokenId, models, ttl }) {
  const allowP = await tokenSections(tokenId);
  if (allowP && !allowP.has('gemini')) throw new HubError(403, 'this API key may not use the Gemini section');
  const gem = new Set((await q(`SELECT name FROM models WHERE provider='gemini'`)).map((r) => r.name));
  const list = (models || []).filter(Boolean).filter((m) => gem.has(m));
  const ttlSec = Math.min(Math.max(+ttl || 300, 10), 900);
  for (const model of list) {
    const key = await pickKey(model, `lease:${user.username}`, ttlSec, { scope: 'pool' });
    if (!key) continue;
    const id = crypto.randomUUID();
    await q(`INSERT INTO leases(id, key_id, model, user_id, token_id, expires_at) VALUES($1,$2,$3,$4,$5, now() + make_interval(secs => $6::float8))`, [id, key.id, model, user.id, tokenId, ttlSec]);
    return { lease_id: id, api_key: decrypt(key.secret), model, key_tail: key.tail, expires_at: new Date(Date.now() + ttlSec * 1000).toISOString() };
  }
  const next = (await Promise.all(list.map(nextAvailable))).filter(Boolean).sort()[0] || null;
  throw new HubError(503, 'no key is available right now', { next_available_at: next });
}
export async function releaseLease({ user, id, outcome, retry, requests }) {
  const [l] = await q('SELECT * FROM leases WHERE id=$1', [id]);
  if (!l) throw new HubError(404, 'unknown or already released lease');
  if (l.user_id !== user.id) throw new HubError(403, 'not your lease');
  const o = ['ok', 'overloaded', 'quota_day', 'quota_minute', 'quota', 'invalid_key', 'model_missing', 'error', 'unused'].includes(outcome) ? outcome : 'ok';
  const retrySec = +retry || (o === 'quota_day' ? secondsToMidnight('America/Los_Angeles') + 60 : o === 'quota_minute' ? 65 : o === 'quota' ? 65 : 30);
  if (o !== 'unused') await applyOutcome(l.key_id, l.model, o, retrySec);
  const n = o === 'ok' ? Math.min(Math.max(parseInt(requests, 10) || 1, 1), 1000) : 1;
  if (o !== 'unused') await q(`INSERT INTO usage(user_id, token_id, key_id, model, outcome) SELECT $1::int,$2::int,$3::int,$4::text,$5::text FROM generate_series(1,$6::int)`, [user.id, l.token_id, l.key_id, l.model, o, n]);
  await freeKey(l.key_id);
  await q('DELETE FROM leases WHERE id=$1', [id]);
  return { released: true };
}

/* ---------- adding / checking keys ---------- */
async function verifyKey(secret) {
  const ml = await modelList(secret);
  if (ml.status === 200 && ml.models) { await syncModels(ml.models); return { verdict: 'ok' }; }
  if ([400, 401, 403].includes(ml.status)) throw new HubError(400, 'Google rejected this key (wrong, disabled, or not a Gemini key)' + (ml.message ? ': ' + ml.message.slice(0, 160) : ''));
  // Google did not answer the list: fall back to a tiny test call
  const models = await q(`SELECT name, kind FROM models WHERE provider='gemini' AND enabled AND (dead_until IS NULL OR dead_until < now()) ORDER BY (kind='text') DESC, name`);
  let last = 'no model is enabled';
  for (const m of models) {
    const res = await callGemini(secret, m.name, tinyBody(m.kind), 30000, methodFor(m.kind));
    const c = classify(res);
    if (['ok', 'quota_day', 'quota_minute', 'quota'].includes(c.outcome)) return { verdict: c.outcome };
    if (c.outcome === 'invalid_key') throw new HubError(400, 'Google rejected this key (wrong, disabled, or not a Gemini key)');
    last = c.outcome === 'error' ? `could not reach Google (${res.status || 'network'})` : c.outcome;
  }
  throw new HubError(502, `could not verify the key: ${last}`);
}
// Keys of other providers: one tiny real call to the provider's first model (their model lists are often public, so
// a list call would not prove the key works). 429 still proves the key is real.
async function providerModels(provider) {
  return q(`SELECT m.name, m.kind, m.provider, m.upstream, m.caps, m.score, p.style, p.base_url FROM models m JOIN providers p ON p.id = m.provider
    WHERE m.provider=$1 AND m.enabled ORDER BY m.score DESC NULLS LAST, m.name`, [provider]);
}
async function verifyProviderKey(provider, secret) {
  const ms = await providerModels(provider);
  if (!ms.length) throw new HubError(400, 'this provider has no model switched on');
  let last = '';
  for (const m of ms.slice(0, 3)) {
    const res = await callModel(m, secret, tinyGeminiBody(), 30000);
    const c = classifyFor(m, res);
    if (['ok', 'quota_day', 'quota_minute', 'quota'].includes(c.outcome)) return { verdict: c.outcome };
    if (c.outcome === 'invalid_key') throw new HubError(400, 'the provider rejected this key' + (res.json && res.json.error && res.json.error.message ? ': ' + String(res.json.error.message).slice(0, 160) : ''));
    last = c.outcome;
  }
  throw new HubError(502, `could not verify the key (${last || 'no answer'}) — try again in a minute`);
}
const verifyFor = (provider, secret) => (provider === 'gemini' ? verifyKey(secret) : verifyProviderKey(provider, secret));

// Keep the hub's model list in step with what Google really offers: switch off names Google does not know,
// and when a kind (text / voice / embeddings) has no working model left, add the best match from Google's list.
const version = (n) => { if (/latest/.test(n)) return 99; const m = n.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
function pickMany(list, kind, n) {
  const gen = list.filter((m) => m.methods.includes(kind === 'embed' ? 'embedContent' : 'generateContent'));
  const rank = (a, b) => /preview|exp/.test(a.name) - /preview|exp/.test(b.name) || version(b.name) - version(a.name) || a.name.length - b.name.length;
  if (kind === 'embed') return gen.filter((m) => /embedding/.test(m.name)).sort(rank).slice(0, n);
  if (kind === 'tts') return gen.filter((m) => /tts/.test(m.name)).sort(rank).slice(0, n);
  return gen.filter((m) => /^gemini-/.test(m.name) && /flash|pro|^gemini-4-/.test(m.name) && !/tts|image|live|audio|embed|thinking|computer|robotics|native/.test(m.name)).sort(rank).slice(0, n);
}
function pickBest(list, kind) {
  const gen = list.filter((m) => m.methods.includes(kind === 'embed' ? 'embedContent' : 'generateContent'));
  const rank = (a, b) => version(b.name) - version(a.name) || /preview|exp/.test(a.name) - /preview|exp/.test(b.name) || a.name.length - b.name.length;
  if (kind === 'embed') return gen.filter((m) => /embedding/.test(m.name)).sort(rank).slice(0, 1);
  if (kind === 'tts') return gen.filter((m) => /tts/.test(m.name) && /flash/.test(m.name)).sort(rank).slice(0, 1);
  const plain = gen.filter((m) => /^gemini-/.test(m.name) && /flash/.test(m.name) && !/tts|image|live|audio|embed|thinking|computer|robotics|native/.test(m.name));
  const stable = plain.filter((m) => !/preview|exp/.test(m.name));
  const pool = stable.length ? stable : plain;
  return [pool.filter((m) => /lite/.test(m.name)).sort(rank)[0], pool.filter((m) => !/lite/.test(m.name)).sort(rank)[0]].filter(Boolean);
}
export async function syncModels(list) {
  if (!list || !list.length) return;
  const names = new Set(list.map((m) => m.name));
  const ours = await q("SELECT name, kind, enabled FROM models WHERE provider='gemini'");
  for (const m of ours) if (m.enabled && !names.has(m.name)) {
    await q('UPDATE models SET enabled=false WHERE name=$1', [m.name]); await logEvent('model_not_on_google', m.name);
  }
  const live = await q("SELECT kind FROM models WHERE enabled AND provider='gemini'");
  for (const kind of ['text', 'tts', 'embed']) {
    if (live.some((m) => m.kind === kind)) continue;
    for (const m of pickBest(list, kind)) {
      await q('INSERT INTO models(name, kind, enabled) VALUES($1,$2,TRUE) ON CONFLICT (name) DO UPDATE SET enabled=TRUE, kind=$2, dead_until=NULL', [m.name, kind]);
      await logEvent('model_auto_added', m.name);
    }
  }
}
// Order models by how they behaved in the last 30 minutes: models that just got stuck or busy go last,
// the rest fastest first (by their average answer time). Models never seen keep their place in the middle.
const HEDGE_MS = parseInt(process.env.HEDGE_MS, 10) || 9000;
// keep = how many models at the front the caller asked for by name: they keep their order (only a stuck one moves back)
async function fastestFirst(order, keep = 0, info = null, rank = null) {
  if (order.length < 2) return order;
  const rows = await q(`SELECT model, avg(ms) FILTER (WHERE outcome='ok')::int AS avg_ok,
      max(ts) FILTER (WHERE outcome='ok') AS last_ok, max(ts) FILTER (WHERE outcome IN ('overloaded','error')) AS last_bad
    FROM usage WHERE ts > now() - interval '30 minutes' AND model = ANY($1::text[]) GROUP BY model`, [order]);
  const h = new Map(rows.map((r) => [r.model, r]));
  // models with a small daily limit (e.g. 20/day) are kept for when the roomy ones (e.g. 500/day) cannot answer
  const caps = new Map((await q('SELECT name, rpd FROM models WHERE name = ANY($1::text[])', [order])).map((r) => [r.name, r.rpd]));
  const small = (m) => { const c = caps.get(m) || 0; return c > 0 && c < 100 ? 1 : 0; };
  const bad = (m) => { const r = h.get(m); return r && r.last_bad && new Date(r.last_bad) > Date.now() - 5 * 60000 && (!r.last_ok || new Date(r.last_bad) > new Date(r.last_ok)) ? 1 : 0; };
  const speed = (m) => { const r = h.get(m); return r && r.avg_ok ? r.avg_ok : 3000; };
  // other providers come after Gemini: they are the overflow with small daily limits. rank 'score' = strongest model first.
  const other = (m) => { const x = info && info.get(m); return x && x.style === 'openai' ? 1 : 0; };
  const score = (m) => { const x = info && info.get(m); return x && x.score != null ? -x.score : 0; };
  const restCmp = rank === 'score'
    ? (a, b) => bad(a.m) - bad(b.m) || score(a.m) - score(b.m) || speed(a.m) - speed(b.m) || a.i - b.i
    : (a, b) => bad(a.m) - bad(b.m) || other(a.m) - other(b.m) || small(a.m) - small(b.m) || speed(a.m) - speed(b.m) || a.i - b.i;
  const asked = order.slice(0, keep).map((m, i) => ({ m, i })).sort((a, b) => bad(a.m) - bad(b.m) || a.i - b.i).map((x) => x.m);
  const rest = order.slice(keep).map((m, i) => ({ m, i })).sort(restCmp).map((x) => x.m);
  // a stuck asked-for model goes behind the healthy fallbacks too
  return [...asked.filter((m) => !bad(m)), ...rest.filter((m) => !bad(m)), ...asked.filter(bad), ...rest.filter(bad)];
}
// Spare models: when everything of one kind is busy, add more models of that kind from Google's own list (once per 10 min).
let reserveAt = 0;
export async function addReserveModels(kinds) {
  if (Date.now() - reserveAt < 600000) return false;
  reserveAt = Date.now();
  const keys = await q(`SELECT secret FROM keys WHERE provider='gemini' AND status='ok' AND enabled ORDER BY last_used_at ASC NULLS FIRST LIMIT 2`);
  for (const k of keys) {
    const list = await listModels(decrypt(k.secret));
    if (!list) continue;
    let added = 0;
    for (const kind of kinds) for (const m of pickMany(list, kind, kind === 'text' ? 4 : 2)) {
      const r = await q('INSERT INTO models(name, kind, enabled) VALUES($1,$2,TRUE) ON CONFLICT (name) DO NOTHING RETURNING name', [m.name, kind]);
      if (r.length) { added++; await logEvent('model_auto_added', m.name + ' (spare)'); }
    }
    return added > 0;
  }
  return false;
}
// Returns the existing key that lives in the same Google project as `secret`, null if none, or 'unknown' if the check could not run.
export async function sameProject(secret, exceptId = null) {
  const others = await q(`SELECT id, label, gmail, tail, secret, owner_user_id FROM keys WHERE provider='gemini' AND status='ok' AND ($1::int IS NULL OR id <> $1::int) ORDER BY id`, [exceptId]);
  if (!others.length) return null;
  const marker = await uploadMarker(secret);
  if (!marker) return 'unknown';
  try {
    let unknown = false;
    for (let i = 0; i < others.length; i += 6) {
      const batch = others.slice(i, i + 6);
      const seen = await Promise.all(batch.map(async (k) => { const names = await listFileNames(decrypt(k.secret)); if (names === null) unknown = true; return names && names.includes(marker) ? k : null; }));
      const hit = seen.find(Boolean);
      if (hit) return hit;
    }
    return unknown ? 'unknown' : null;
  } finally { await deleteFile(secret, marker).catch(() => {}); }
}
function projectError(hit, revealWho) {
  return new HubError(409, 'this key is from the same Google project as ' + (revealWho ? `"${hit.label || hit.gmail}" (…${hit.tail})` : 'a key already in the hub') +
    ' — keys in one project share one quota, so it would add nothing. Create the key in a NEW Google project.');
}

const OTHER_KEY_RE = /^[\x21-\x7e]{8,400}$/;
export async function addKey({ gmail, label, key, ownerUserId = null, shared = true, provider = 'gemini' }) {
  provider = String(provider || 'gemini');
  const [prov] = await q('SELECT * FROM providers WHERE id=$1', [provider]);
  if (provider !== 'gemini' && !prov) throw new HubError(400, 'unknown provider');
  if (prov && prov.keyless) throw new HubError(400, 'this provider needs no key');
  const raw = String(gmail || '').trim();
  const gn = raw ? normalizeGmail(raw) : '';
  if (raw && !gn) throw new HubError(400, 'that does not look like an email address (or leave it empty)');
  key = String(key || '').trim();
  if (!(provider === 'gemini' ? KEY_RE : OTHER_KEY_RE).test(key)) throw new HubError(400, 'that does not look like an API key');
  // one Gmail may own several keys (one per Google project); the same key twice, or two keys of one project, is refused
  const dup = await q('SELECT id FROM keys WHERE key_hash=$1', [sha256(key)]);
  if (dup.length) throw new HubError(409, 'this key is already in the hub');
  const { verdict } = await verifyFor(provider, key);
  if (provider === 'gemini') {
    const same = await sameProject(key);
    if (same && same !== 'unknown') throw projectError(same, ownerUserId === null);
    if (same === 'unknown') await logEvent('project_check_skipped', `…${key.slice(-4)}`);
  }
  try {
    const [r] = await q(`INSERT INTO keys(gmail, gmail_norm, label, owner_user_id, secret, key_hash, tail, shared, provider) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [raw, gn, String(label || '').trim().slice(0, 60), ownerUserId, encrypt(key), sha256(key), key.slice(-4), !!shared, provider]);
    await logEvent('key_added', `${provider === 'gemini' ? '' : provider + ': '}${gn || label || 'key'} (…${key.slice(-4)})`);
    return { id: r.id, verdict };
  } catch (e) {
    if (/unique|duplicate/i.test(String(e.message))) throw new HubError(409, 'this key is already in the hub');
    throw e;
  }
}
export async function replaceKey(id, key) {
  const [old] = await q('SELECT provider FROM keys WHERE id=$1', [id]);
  if (!old) throw new HubError(404, 'no such key');
  const provider = old.provider || 'gemini';
  key = String(key || '').trim();
  if (!(provider === 'gemini' ? KEY_RE : OTHER_KEY_RE).test(key)) throw new HubError(400, 'that does not look like an API key');
  const dup = await q('SELECT id FROM keys WHERE key_hash=$1 AND id<>$2', [sha256(key), id]);
  if (dup.length) throw new HubError(409, 'this key is already used by another profile');
  await verifyFor(provider, key);
  if (provider === 'gemini') {
    const same = await sameProject(key, id);
    if (same && same !== 'unknown') throw projectError(same, true);
  }
  await q(`UPDATE keys SET secret=$1, key_hash=$2, tail=$3, status='ok' WHERE id=$4`, [encrypt(key), sha256(key), key.slice(-4), id]);
  await q('DELETE FROM key_models WHERE key_id=$1', [id]);
  await logEvent('key_replaced', `key ${id}`);
}
export async function probeKey(id) {
  const [k] = await q('SELECT * FROM keys WHERE id=$1', [id]);
  if (!k) throw new HubError(404, 'no such key');
  if (k.busy_until && new Date(k.busy_until) > new Date()) return [{ model: '*', outcome: 'skipped_in_use' }];
  const secret = decrypt(k.secret);
  if ((k.provider || 'gemini') !== 'gemini') {
    const ms = await providerModels(k.provider);
    const out = await Promise.all(ms.map(async (m) => {
      const res = await callModel(m, secret, tinyGeminiBody(), 30000);
      const c = classifyFor(m, res);
      await applyOutcome(id, m.name, c.outcome, c.retry, 0);
      return { model: m.name, outcome: c.outcome, ms: res.ms };
    }));
    if (out.some((x) => x.outcome === 'ok') && k.status === 'rejected') await q(`UPDATE keys SET status='ok', fail_streak=0 WHERE id=$1`, [id]);
    return out;
  }
  // 1) Is the key alive? Google's model list answers in well under a second and costs no quota.
  const ml = await modelList(secret);
  if ([400, 401, 403].includes(ml.status)) {
    await q(`UPDATE keys SET status='rejected' WHERE id=$1`, [id]); await logEvent('key_rejected', `…${k.tail}`);
    return [{ model: '*', outcome: 'invalid_key' }];
  }
  if (ml.status === 200 && k.status === 'rejected') { await q(`UPDATE keys SET status='ok', fail_streak=0 WHERE id=$1`, [id]); await logEvent('key_revived', `…${k.tail}`); }
  // 2) One tiny real call per model, all at once. Voice models are skipped (only ~10 a day, too precious to spend
  //    on checks) and so are models this key has already used up today (they would only say 429 again).
  const models = await q(`SELECT m.name, m.kind FROM models m WHERE m.provider='gemini' AND m.enabled AND (m.dead_until IS NULL OR m.dead_until < now())
      AND NOT EXISTS (SELECT 1 FROM key_models km WHERE km.key_id=$1 AND km.model=m.name AND km.cooldown_until > now()) ORDER BY m.name`, [id]);
  return Promise.all(models.map(async (m) => {
    if (m.kind === 'tts') return { model: m.name, outcome: 'skipped_voice' };
    const res = await callGemini(secret, m.name, tinyBody(m.kind), 15000, methodFor(m.kind));
    const c = classify(res);
    await applyOutcome(id, m.name, c.outcome, c.retry, c.limit);
    return { model: m.name, outcome: c.outcome };
  }));
}

// columns the page shows for each API key, with today's use and how many addresses it was used from today
export const TOKEN_COLS = `t.id, t.user_id, t.name, t.tail, t.created_at, t.last_used_at, t.enabled, t.paused_reason, t.daily_limit, t.rpm_limit, t.kinds,
  t.max_output, t.expires_at, t.allowed_ips, t.guard_ips, t.last_ip, t.project_id, t.providers,
  (SELECT count(*)::int FROM usage x WHERE x.token_id=t.id AND x.outcome='ok' AND (x.ts AT TIME ZONE 'Asia/Dhaka')::date = (now() AT TIME ZONE 'Asia/Dhaka')::date) AS today,
  (SELECT count(*)::int FROM token_ips y WHERE y.token_id=t.id AND y.day=(now() AT TIME ZONE 'Asia/Dhaka')::date) AS ips_today`;

/* ---------- read models for the page ---------- */
export async function adminState() {
  const [keys, models, km, rpdUse, leases, users, tokens, events, providers] = await Promise.all([
    q('SELECT k.*, u.username AS owner FROM keys k LEFT JOIN users u ON u.id = k.owner_user_id ORDER BY k.id'),
    q('SELECT * FROM models ORDER BY name'),
    q('SELECT * FROM key_models WHERE cooldown_until > now()'),
    q(`SELECT key_id, model, count(*)::int AS n FROM usage WHERE outcome='ok' AND ${DAY_PT('ts')} GROUP BY 1,2`),
    q('SELECT l.*, u.username FROM leases l JOIN users u ON u.id=l.user_id WHERE l.expires_at > now()'),
    q('SELECT id, username, role, daily_limit, enabled, created_at FROM users ORDER BY id'),
    q(`SELECT ${TOKEN_COLS}, u.username FROM tokens t JOIN users u ON u.id=t.user_id ORDER BY t.id`),
    q(`SELECT ts, kind, detail FROM events ORDER BY id DESC LIMIT 60`),
    q('SELECT * FROM providers ORDER BY created_at, id'),
  ]);
  const now = Date.now();
  const cool = new Map(km.map((r) => [r.key_id + '|' + r.model, r]));
  const used = new Map(rpdUse.map((r) => [r.key_id + '|' + r.model, r.n]));
  const status = {};
  for (const m of models) {
    const rows = keys.filter((k) => (k.provider || 'gemini') === (m.provider || 'gemini')).map((k) => {
      const base = { key_id: k.id, label: k.label, gmail: k.gmail, tail: k.tail, owner_id: k.owner_user_id, shared: k.shared, used: used.get(k.id + '|' + m.name) || 0, rpd: m.rpd };
      if (k.status === 'rejected') return { ...base, state: 'rejected' };
      if (!k.enabled) return { ...base, state: 'off' };
      if (m.dead_until && new Date(m.dead_until) > now) return { ...base, state: 'model_off' };
      const c = cool.get(k.id + '|' + m.name);
      if (c) return { ...base, state: 'cooling', until: new Date(c.cooldown_until).getTime() / 1000, reason: c.reason };
      if (m.rpd && (used.get(k.id + '|' + m.name) || 0) >= m.rpd) return { ...base, state: 'cooling', until: Date.now() / 1000 + secondsToMidnight('America/Los_Angeles'), reason: 'rpd' };
      if (k.busy_until && new Date(k.busy_until) > now) return { ...base, state: 'in_use', lease: { agent: (k.busy_by || '').replace(/^(user|lease):/, ''), expires_at: new Date(k.busy_until).getTime() / 1000 } };
      return { ...base, state: 'available', _lu: k.last_used_at ? new Date(k.last_used_at).getTime() : 0 };
    });
    const avail = rows.filter((r) => r.state === 'available').sort((a, b) => a._lu - b._lu);
    avail.forEach((r, i) => { r.position = i + 1; delete r._lu; });
    const order = { available: 0, in_use: 1, cooling: 2, model_off: 3, rejected: 4, off: 5 };
    rows.sort((a, b) => order[a.state] - order[b.state] || (a.position || 0) - (b.position || 0) || (a.until || 0) - (b.until || 0));
    status[m.name] = rows;
  }
  return {
    count_reset_at: new Date(Date.now() + secondsToMidnight('America/Los_Angeles') * 1000).toISOString(),
    profiles: keys.filter((k) => (k.provider || 'gemini') === 'gemini').map((k) => ({ today: rpdUse.filter((r) => r.key_id === k.id).reduce((a, r) => a + r.n, 0), id: k.id, gmail: k.gmail, label: k.label, tail: k.tail, status: k.status, enabled: k.enabled, owner: k.owner, owner_id: k.owner_user_id, shared: k.shared, last_used_at: k.last_used_at ? new Date(k.last_used_at).getTime() / 1000 : null })),
    models: models.map((m) => ({ name: m.name, kind: m.kind, rpd: m.rpd, rpm: m.rpm, enabled: m.enabled, provider: m.provider || 'gemini', upstream: m.upstream, score: m.score, caps: m.caps, label: m.label,
      dead: !!(m.dead_until && new Date(m.dead_until) > now) })),
    providers: providers.map((p) => {
      const pk = keys.filter((k) => (k.provider || 'gemini') === p.id);
      const pm = models.filter((m) => (m.provider || 'gemini') === p.id);
      return { id: p.id, name: p.name, style: p.style, base_url: p.base_url, keyless: p.keyless, enabled: p.enabled, custom: p.custom, signup: p.signup, note: p.note,
        keys: pk.map((k) => ({ id: k.id, label: k.label, tail: k.tail, status: k.status, enabled: k.enabled, today: rpdUse.filter((r) => r.key_id === k.id).reduce((a, r) => a + r.n, 0) })),
        models: pm.map((m) => m.name), ready: pk.some((k) => k.enabled && k.status === 'ok') };
    }),
    status, users, tokens: tokens.map((t) => ({ ...t, created_at: iso(t.created_at), expires_at: t.expires_at ? iso(t.expires_at) : null, last_used_at: t.last_used_at ? new Date(t.last_used_at).getTime() / 1000 : null })),
    leases: leases.map((l) => ({ id: l.id, username: l.username, model: l.model, expires_at: new Date(l.expires_at).getTime() / 1000 })),
    events: events.map((e) => ({ ts: new Date(e.ts).getTime() / 1000, kind: e.kind, detail: e.detail })),
    now: Date.now() / 1000,
  };
}

// what one caller can use right now: shared keys + their own keys (admin sees everything). No Gmail, no key tails.
export async function publicStatus(viewer, tokenId = null, pre = null) {
  const s = pre ? { ...pre } : await adminState();
  const allowP = await tokenSections(tokenId);
  if (allowP) s.models = s.models.filter((m) => allowP.has(m.provider || 'gemini'));
  const sees = (r) => !viewer || viewer.role === 'admin' || r.shared || r.owner_id === viewer.id;
  return {
    models: s.models.filter((m) => m.enabled && !m.dead && (m.provider === 'gemini' || (s.providers.find((p) => p.id === m.provider) || {}).ready && (s.providers.find((p) => p.id === m.provider) || {}).enabled)).map((m) => {
      const rows = (s.status[m.name] || []).filter(sees);
      const ready = rows.filter((r) => r.state === 'available').length;
      const busy = rows.filter((r) => r.state === 'in_use').length;
      const untils = rows.filter((r) => r.state === 'cooling').map((r) => r.until).concat(rows.filter((r) => r.state === 'in_use').map((r) => r.lease.expires_at)).sort();
      return { name: m.name, kind: m.kind, provider: m.provider, label: m.label, score: m.score, caps: m.caps, ready, busy, total: rows.length, working: ready > 0,
        next_available_at: ready ? null : untils[0] ? new Date(untils[0] * 1000).toISOString() : null };
    }),
  };
}

export async function usageReport() {
  const users = await q(`
    SELECT u.id, u.username, u.role, u.daily_limit, u.rpm_limit, u.enabled,
      COALESCE(SUM((x.outcome='ok' AND x.source='pool' AND ${DAY_BD('x.ts')})::int),0)::int AS today_requests,
      COALESCE(SUM((x.outcome='ok' AND x.source='own' AND ${DAY_BD('x.ts')})::int),0)::int AS today_own,
      COALESCE(SUM(CASE WHEN x.outcome='ok' AND ${DAY_BD('x.ts')} THEN x.total_tokens ELSE 0 END),0)::bigint AS today_tokens,
      COALESCE(SUM((x.outcome='ok')::int),0)::int AS total_requests,
      COALESCE(SUM(CASE WHEN x.outcome='ok' THEN x.total_tokens ELSE 0 END),0)::bigint AS total_tokens,
      COUNT(DISTINCT CASE WHEN x.outcome='ok' THEN x.key_id END)::int AS keys_used,
      (SELECT count(*)::int FROM keys k WHERE k.owner_user_id = u.id) AS keys_given,
      MAX(x.ts) AS last_used
    FROM users u LEFT JOIN usage x ON x.user_id = u.id GROUP BY u.id ORDER BY u.id`);
  return users.map((u) => ({ ...u, today_tokens: +u.today_tokens, total_tokens: +u.total_tokens, last_used: u.last_used ? new Date(u.last_used).getTime() / 1000 : null }));
}

export async function wallet(user) {
  const [r] = await q(`SELECT
      COALESCE(SUM((outcome='ok' AND source='pool')::int),0)::int AS pool_used,
      COALESCE(SUM((outcome='ok' AND source='own')::int),0)::int AS own_used,
      COALESCE(SUM(CASE WHEN outcome='ok' THEN total_tokens ELSE 0 END),0)::bigint AS tokens
    FROM usage WHERE user_id=$1 AND ${DAY_BD('ts')}`, [user.id]);
  const [{ n }] = await q(`SELECT count(*)::int AS n FROM keys WHERE owner_user_id=$1 AND enabled AND status='ok'`, [user.id]);
  const unlimited = user.role === 'admin';
  return { pool_used: r.pool_used, pool_limit: unlimited ? null : user.daily_limit, pool_left: unlimited ? null : Math.max(0, user.daily_limit - r.pool_used),
    own_used: r.own_used, own_keys: n, tokens_today: +r.tokens, resets_at: new Date(Date.now() + secondsToMidnight('Asia/Dhaka') * 1000).toISOString() };
}

export async function userDetail(userId, showGmail = true) {
  const [byKey, byModel, byDay] = await Promise.all([
    q(`SELECT k.id AS key_id, k.label, k.gmail, k.tail, count(*)::int AS requests, COALESCE(sum(x.total_tokens),0)::bigint AS tokens
       FROM usage x JOIN keys k ON k.id = x.key_id WHERE x.user_id=$1 AND x.outcome='ok' GROUP BY k.id ORDER BY requests DESC`, [userId]),
    q(`SELECT model, count(*)::int AS requests, COALESCE(sum(total_tokens),0)::bigint AS tokens FROM usage WHERE user_id=$1 AND outcome='ok' GROUP BY model ORDER BY requests DESC`, [userId]),
    q(`SELECT (ts AT TIME ZONE 'Asia/Dhaka')::date::text AS day, count(*)::int AS requests, COALESCE(sum(total_tokens),0)::bigint AS tokens
       FROM usage WHERE user_id=$1 AND outcome='ok' AND ts > now() - interval '14 days' GROUP BY 1 ORDER BY 1 DESC`, [userId]),
  ]);
  const n = (r) => ({ ...r, tokens: +r.tokens });
  // normal users only see anonymous key tails, never other people's Gmail or labels
  const hide = (r) => (showGmail ? r : { key_id: r.key_id, tail: r.tail, requests: r.requests, tokens: r.tokens });
  return { by_key: byKey.map(n).map(hide), by_model: byModel.map(n), by_day: byDay.map(n) };
}
/* ---------- sections, combined limit, projects ---------- */
export async function tokenSections(tokenId) {
  if (!tokenId) return null;
  const [t] = await q('SELECT providers FROM tokens WHERE id=$1', [tokenId]);
  return t && t.providers ? new Set(t.providers.split(',').filter(Boolean)) : null;
}
const UTC_DAY = (c) => `${c} >= (date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')`;
// What every section together allows today. Per key and model: the provider's published free limit (or the one Google
// itself reported in a 429). Sections with only a per-minute cap have no daily number: they are counted per minute.
export async function capacity() {
  const [provs, keys, models, use, outRows] = await Promise.all([
    q('SELECT * FROM providers ORDER BY created_at, id'),
    q(`SELECT id, provider FROM keys WHERE enabled AND status='ok'`),
    q(`SELECT name, kind, provider, label, rpd, rpm FROM models WHERE enabled AND (dead_until IS NULL OR dead_until < now()) ORDER BY name`),
    q(`SELECT key_id, model, count(*) FILTER (WHERE ${DAY_PT('ts')})::int AS pt, count(*) FILTER (WHERE ${UTC_DAY('ts')})::int AS utc,
         COALESCE(sum(total_tokens) FILTER (WHERE ${UTC_DAY('ts')}), 0)::bigint AS utc_tokens
       FROM usage WHERE outcome='ok' AND ts > now() - interval '2 days' AND key_id IS NOT NULL GROUP BY 1, 2`),
    q(`SELECT key_id, model FROM key_models WHERE cooldown_until > now() AND reason IN ('quota_day', 'rpd')`),
  ]);
  // same-project engine: a Gemini key that ran out today after using well under its limit shares one Google project
  // (one allowance) with another key, so its allowance is not counted again
  const hitRows = await q(`SELECT DISTINCT key_id, model FROM usage WHERE outcome='quota_day' AND ts > now() - interval '2 days' AND ${DAY_PT('ts')}`);
  const hit = new Set(hitRows.map((r) => r.key_id + '|' + r.model));
  const usedOf = new Map(use.map((r) => [r.key_id + '|' + r.model, r]));
  // per-key allowances count every model of the key, also ones switched off or dead since
  const keyUse = new Map(), keyOut = new Set(outRows.map((r) => r.key_id));
  for (const r of use) { const o = keyUse.get(r.key_id) || { pt: 0, utc: 0 }; o.pt += r.pt; o.utc += r.utc; keyUse.set(r.key_id, o); }
  const out = new Set(outRows.map((r) => r.key_id + '|' + r.model));
  const blank = () => ({ limit: 0, used: 0, used_all: 0, rpm_uncapped: 0, tokens_limit: 0, tokens_used: 0, unknown: 0 });
  const total = { text: blank(), tts: blank(), embed: blank() };
  const nextPT = new Date(Date.now() + secondsToMidnight('America/Los_Angeles') * 1000).toISOString();
  const nextUTC = new Date(Math.ceil(Date.now() / 864e5) * 864e5).toISOString();
  const sections = [];
  for (const p of provs) {
    const pk = p.enabled ? keys.filter((k) => k.provider === p.id) : [];
    const pm = models.filter((m) => (m.provider || 'gemini') === p.id);
    const gem = p.id === 'gemini', day = gem || p.style === 'vertex' ? 'pt' : 'utc';
    const perKey = p.limit_per === 'key';
    const sec = { id: p.id, name: p.name, enabled: p.enabled, keyless: p.keyless, per: p.limit_per, rpd: p.rpd, rpm: p.rpm, tpd: p.tpd,
      custom_limits: p.limits_custom, free: FREE[p.id] || null, signup: p.signup || '', keys: pk.length, resets_at: day === 'pt' ? nextPT : nextUTC, models: [], kinds: {} };
    const k0 = () => (sec.kinds.text ||= blank());
    const sharedKeys = new Set();
    for (const m of pm) {
      const g = gem ? geminiLimit(m.name) : {};
      const rpd = m.rpd > 0 ? m.rpd : gem ? g.rpd : perKey ? null : p.rpd;
      const rpm = m.rpm > 0 ? m.rpm : gem ? g.rpm : perKey ? null : p.rpm;
      let used = 0, usedAll = 0, tokens = 0, twins = 0;
      for (const k of pk) {
        const r = usedOf.get(k.id + '|' + m.name) || {};
        const n = r[day] || 0;
        usedAll += n; tokens += +(r.utc_tokens || 0);
        if (gem && rpd && hit.has(k.id + '|' + m.name) && n < rpd * 0.6) { twins++; sharedKeys.add(k.id); used += n; continue; }
        if (rpd) used += out.has(k.id + '|' + m.name) ? rpd : Math.min(n, rpd);
      }
      const row = { name: m.name, label: m.label || m.name, kind: m.kind, rpd, rpm, estimated: gem && !(m.rpd > 0) && rpd != null,
        limit: rpd ? rpd * Math.max(pk.length - twins, Math.min(pk.length, 1)) : null, shared_keys: Math.min(twins, Math.max(pk.length - 1, 0)), used: rpd ? used : usedAll, used_all: usedAll, rpm_total: rpm ? rpm * pk.length : null, tokens };
      sec.models.push(row);
      const K = (sec.kinds[m.kind] ||= blank());
      K.used_all += usedAll; K.tokens_used += tokens;
      if (!perKey) {
        if (row.limit != null) { K.limit += row.limit; K.used += Math.min(row.used, row.limit); }
        else if (row.rpm_total) K.rpm_uncapped += row.rpm_total;
        else if (pk.length) K.unknown += 1;
        if (p.tpd) K.tokens_limit += p.tpd * pk.length;
      }
    }
    if (perKey && pm.length) {
      // one allowance per key, shared by all of the key's models
      const K = k0();
      if (p.rpd) {
        for (const k of pk) {
          const n = (keyUse.get(k.id) || {})[day] || 0;
          const gone = keyOut.has(k.id);
          K.used += gone ? p.rpd : Math.min(n, p.rpd);
        }
        K.limit += p.rpd * pk.length;
      } else if (p.rpm) K.rpm_uncapped += p.rpm * pk.length;
      else if (pk.length) K.unknown += 1;
      if (p.tpd) K.tokens_limit += p.tpd * pk.length;
    }
    for (const [kind, K] of Object.entries(sec.kinds)) {
      K.left = Math.max(0, K.limit - K.used);
      const T = total[kind] || (total[kind] = blank());
      for (const f of ['limit', 'used', 'used_all', 'rpm_uncapped', 'tokens_limit', 'tokens_used', 'unknown']) T[f] += K[f];
    }
    sec.ready = pk.length > 0 && pm.length > 0;
    sec.shared_keys = sharedKeys.size;
    sections.push(sec);
  }
  for (const T of Object.values(total)) T.left = Math.max(0, T.limit - T.used);
  return { total, sections, sections_ready: sections.filter((s) => s.ready).length, generated_at: new Date().toISOString() };
}

const BD_MIDNIGHT = `((now() AT TIME ZONE 'Asia/Dhaka')::date::timestamp AT TIME ZONE 'Asia/Dhaka')`;
const DAY_BD2 = (c) => `(${c} AT TIME ZONE 'Asia/Dhaka')::date = (now() AT TIME ZONE 'Asia/Dhaka')::date`;
// Projects = who a hub API key is for. Their numbers come from the requests made with their keys.
export async function listProjects(userId = null) {
  // bounded to 30 days so it stays cheap on every refresh; "total" = the last 30 days
  const rows = await q(`SELECT p.id, p.user_id, u.username AS owner, p.name, p.person, p.note, p.created_at,
      (SELECT count(*) FROM tokens t2 WHERE t2.project_id = p.id)::int AS keys,
      count(x.id) FILTER (WHERE x.outcome='ok' AND x.ts >= ${BD_MIDNIGHT})::int AS today,
      COALESCE(sum(x.total_tokens) FILTER (WHERE x.outcome='ok' AND x.ts >= ${BD_MIDNIGHT}), 0)::bigint AS today_tokens,
      count(x.id) FILTER (WHERE x.outcome='ok' AND x.ts > now() - interval '7 days')::int AS week,
      count(x.id) FILTER (WHERE x.outcome='ok')::int AS month,
      COALESCE(sum(x.total_tokens) FILTER (WHERE x.outcome='ok'), 0)::bigint AS month_tokens,
      count(x.id) FILTER (WHERE x.outcome<>'ok')::int AS month_failed,
      max(x.ts) AS last_used
    FROM projects p JOIN users u ON u.id = p.user_id LEFT JOIN tokens t ON t.project_id = p.id
      LEFT JOIN usage x ON x.token_id = t.id AND x.ts > now() - interval '30 days'
    WHERE ($1::int IS NULL OR p.user_id = $1) GROUP BY p.id, u.username ORDER BY lower(p.name)`, [userId]);
  return rows.map((r) => ({ ...r, today_tokens: +r.today_tokens, month_tokens: +r.month_tokens, total: r.month, total_tokens: +r.month_tokens,
    created_at: new Date(r.created_at).toISOString(), last_used: r.last_used ? new Date(r.last_used).getTime() / 1000 : null }));
}
// requests that belong to no project: the web chat, and keys made before projects existed
export async function unassignedUsage(userId = null) {
  const [r] = await q(`SELECT count(*) FILTER (WHERE x.outcome='ok' AND ${DAY_BD2('x.ts')})::int AS today,
      count(*) FILTER (WHERE x.outcome='ok' AND x.ts > now() - interval '30 days')::int AS month,
      COALESCE(sum(x.total_tokens) FILTER (WHERE x.outcome='ok' AND x.ts > now() - interval '30 days'), 0)::bigint AS month_tokens
    FROM usage x LEFT JOIN tokens t ON t.id = x.token_id WHERE x.ts > now() - interval '30 days' AND (x.token_id IS NULL OR t.project_id IS NULL) AND ($1::int IS NULL OR x.user_id = $1)`, [userId]);
  return { ...r, month_tokens: +r.month_tokens };
}
export async function projectDetail(id, days = 30) {
  days = Math.min(Math.max(parseInt(days, 10) || 30, 1), 365);
  const W = `t.project_id = $1 AND x.ts > now() - make_interval(days => $2::int)`;
  const [bySection, byModel, byKey, byDay, failed, [sum]] = await Promise.all([
    q(`SELECT COALESCE(m.provider, substring(x.model from '@([^@]+)$'), 'gemini') AS provider, COALESCE(p.name, m.provider, substring(x.model from '@([^@]+)$'), 'gemini') AS name, count(*)::int AS requests,
         COALESCE(sum(x.total_tokens), 0)::bigint AS tokens FROM usage x JOIN tokens t ON t.id = x.token_id LEFT JOIN models m ON m.name = x.model
         LEFT JOIN providers p ON p.id = COALESCE(m.provider, substring(x.model from '@([^@]+)$')) WHERE ${W} AND x.outcome='ok' GROUP BY 1, 2 ORDER BY requests DESC`, [id, days]),
    q(`SELECT x.model, count(*)::int AS requests, COALESCE(sum(x.total_tokens), 0)::bigint AS tokens FROM usage x JOIN tokens t ON t.id = x.token_id
         WHERE ${W} AND x.outcome='ok' GROUP BY 1 ORDER BY requests DESC`, [id, days]),
    q(`SELECT t.id, t.name, t.tail, t.providers, count(x.id) FILTER (WHERE x.outcome='ok')::int AS requests, COALESCE(sum(x.total_tokens) FILTER (WHERE x.outcome='ok'), 0)::bigint AS tokens,
         max(x.ts) AS last_used FROM tokens t LEFT JOIN usage x ON x.token_id = t.id AND x.ts > now() - make_interval(days => $2::int)
         WHERE t.project_id = $1 GROUP BY t.id ORDER BY requests DESC, t.id`, [id, days]),
    q(`SELECT (x.ts AT TIME ZONE 'Asia/Dhaka')::date::text AS day, count(*) FILTER (WHERE x.outcome='ok')::int AS requests,
         COALESCE(sum(x.total_tokens) FILTER (WHERE x.outcome='ok'), 0)::bigint AS tokens, count(*) FILTER (WHERE x.outcome<>'ok')::int AS failed
         FROM usage x JOIN tokens t ON t.id = x.token_id WHERE ${W} GROUP BY 1 ORDER BY 1 DESC`, [id, days]),
    q(`SELECT x.outcome, count(*)::int AS n FROM usage x JOIN tokens t ON t.id = x.token_id WHERE ${W} AND x.outcome<>'ok' GROUP BY 1 ORDER BY n DESC`, [id, days]),
    q(`SELECT count(*) FILTER (WHERE x.outcome='ok')::int AS requests, COALESCE(sum(x.prompt_tokens) FILTER (WHERE x.outcome='ok'), 0)::bigint AS prompt_tokens,
         COALESCE(sum(x.output_tokens) FILTER (WHERE x.outcome='ok'), 0)::bigint AS output_tokens, COALESCE(sum(x.total_tokens) FILTER (WHERE x.outcome='ok'), 0)::bigint AS tokens,
         count(*) FILTER (WHERE x.outcome<>'ok')::int AS failed, COALESCE(avg(x.ms) FILTER (WHERE x.outcome='ok'), 0)::int AS avg_ms
         FROM usage x JOIN tokens t ON t.id = x.token_id WHERE ${W}`, [id, days]),
  ]);
  const n = (r) => ({ ...r, tokens: +r.tokens });
  return { days, summary: { ...sum, prompt_tokens: +sum.prompt_tokens, output_tokens: +sum.output_tokens, tokens: +sum.tokens },
    by_section: bySection.map(n), by_model: byModel.map(n), by_key: byKey.map((r) => ({ ...n(r), last_used: r.last_used ? new Date(r.last_used).getTime() / 1000 : null })),
    by_day: byDay.map(n), failed };
}
/* ---------- admin tools ---------- */
export async function requestLog({ errorsOnly = false, limit = 200 } = {}) {
  const rows = await q(`SELECT x.ts, x.model, x.outcome, x.source, x.total_tokens, x.ms, u.username, k.tail, k.label, t.name AS token_name
    FROM usage x LEFT JOIN users u ON u.id = x.user_id LEFT JOIN keys k ON k.id = x.key_id LEFT JOIN tokens t ON t.id = x.token_id
    WHERE ($1::boolean = false OR x.outcome <> 'ok') ORDER BY x.id DESC LIMIT $2::int`, [errorsOnly, Math.min(limit, 500)]);
  return rows.map((r) => ({ ...r, ts: new Date(r.ts).getTime() / 1000 }));
}
export async function discoverModels() {
  const keys = await q(`SELECT secret FROM keys WHERE provider='gemini' AND status='ok' AND enabled ORDER BY last_used_at ASC NULLS FIRST LIMIT 3`);
  for (const k of keys) { const list = await listModels(decrypt(k.secret)); if (list) { await syncModels(list); return list; } }
  throw new HubError(502, keys.length ? 'Google did not return a model list' : 'add a working key first');
}
// daily job: try rejected keys again, and drop old logs
export async function dailyMaintenance() {
  const out = { rechecked: 0, revived: 0 };
  for (const k of await q(`SELECT id, secret, tail, provider FROM keys WHERE status='rejected' ORDER BY id LIMIT 20`)) {
    out.rechecked++;
    try { await verifyFor(k.provider || 'gemini', decrypt(k.secret)); await q(`UPDATE keys SET status='ok', fail_streak=0 WHERE id=$1`, [k.id]); await logEvent('key_revived', `…${k.tail}`); out.revived++; } catch {}
  }
  const days = Math.max(30, parseInt(process.env.USAGE_KEEP_DAYS, 10) || 180);
  await q(`DELETE FROM usage WHERE ts < now() - make_interval(days => $1::int)`, [days]);
  await q(`DELETE FROM events WHERE ts < now() - interval '60 days'`);
  await q(`DELETE FROM login_attempts WHERE ts < now() - interval '1 day'`);
  await q(`DELETE FROM leases WHERE expires_at < now() - interval '1 day'`);
  await q(`DELETE FROM uploads WHERE created_at < now() - interval '47 hours'`); // Google deletes uploaded files after 48 hours
  // newer Gemini models (e.g. Gemini 4) show up on Google's list: pick them up once a day
  try { await discoverModels(); } catch {}
  return out;
}
export { tx };
