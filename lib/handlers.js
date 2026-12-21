import { q } from './db.js';
import { authenticate, checkOrigin, login, logoutCookie, sessionCookie } from './auth.js';
import { hashPassword, verifyPassword, sha256, newToken } from './crypto.js';
import { pcmToWav } from './gemini.js';
import crypto from 'node:crypto';
import * as pool from './pool.js';
import { HubError } from './pool.js';

// Big bodies (voice audio is often 5-20 MB) are streamed in 1 MB pieces: Vercel caps plain responses at 4.5 MB,
// streamed ones are not capped. Small ones go out in one piece.
function streamed(data, status, headers) {
  const buf = typeof data === 'string' ? Buffer.from(data) : data;
  if (buf.length < 3_000_000) return new Response(buf, { status, headers });
  let i = 0;
  const body = new ReadableStream({ pull(c) { if (i >= buf.length) return c.close(); c.enqueue(new Uint8Array(buf.subarray(i, i + 1_000_000))); i += 1_000_000; } });
  return new Response(body, { status, headers });
}
const J = (obj, status = 200, headers = {}) => streamed(JSON.stringify(obj), status, { 'content-type': 'application/json', ...headers });
async function body(req) {
  if (+(req.headers.get('content-length') || 0) > 4_400_000) throw new HubError(413, 'request too large (max 4.4 MB: send audio as 16 kHz mono, or in shorter pieces)');
  try { const b = await req.json(); return b && typeof b === 'object' ? b : {}; } catch { return {}; } }
function retryAfter(extra = {}) {
  const t = extra.next_available_at || extra.resets_at;
  return t ? { 'retry-after': String(Math.max(1, Math.ceil((new Date(t) - Date.now()) / 1000))) } : {};
}
function fail(e) {
  if (e instanceof HubError) return J({ error: e.message, ...e.extra }, e.status, retryAfter(e.extra));
  console.error(e);
  return J({ error: 'internal error' }, 500);
}
const needAdmin = (a) => { if (a.user.role !== 'admin') throw new HubError(403, 'admin only'); };
const int = (v) => { const n = parseInt(v, 10); if (!Number.isFinite(n)) throw new HubError(400, 'bad id'); return n; };
const me = (u) => ({ id: u.id, username: u.username, role: u.role, daily_limit: u.daily_limit });
const textOf = (j) => ((j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map((p) => p.text || '').join('');
async function textModels() { return (await pool.usableModels()).filter((m) => m.kind === 'text').map((m) => m.name); }
const originOf = (req) => { const h = req.headers.get('x-forwarded-host') || req.headers.get('host'); const pr = req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', ''); return `${pr}://${h}`; };

/* ---------------- web page API: /api/... ---------------- */

// The rules an owner can put on one API key. Everything is optional; 0 / empty = no extra rule.
function tokenRules(d) {
  const n = (v, max) => Math.max(0, Math.min(max, parseInt(v, 10) || 0));
  const kinds = [].concat(d.kinds || []).map(String).filter((k) => ['text', 'tts', 'embed'].includes(k));
  const ips = String(d.allowed_ips || '').split(/[\s,]+/).filter(Boolean);
  if (ips.some((ip) => !/^[0-9a-fA-F:.]{3,45}$/.test(ip))) throw new HubError(400, 'allowed IPs: write plain addresses like 203.0.113.7, separated by commas');
  let exp = null;
  if (d.expires_days !== undefined && d.expires_days !== '' && +d.expires_days > 0) exp = new Date(Date.now() + n(d.expires_days, 3650) * 86400000);
  return { daily_limit: n(d.daily_limit, 1e7), rpm_limit: n(d.rpm_limit, 1e5), kinds: kinds.join(','), max_output: n(d.max_output, 1e6),
    allowed_ips: ips.join(','), guard_ips: n(d.guard_ips, 1e5), expires_at: exp };
}


export async function api(req, parts) {
  try {
    const [a, b] = parts;
    if (req.method === 'POST') checkOrigin(req);
    if (a === 'login' && req.method === 'POST') {
      const { username, password } = await body(req);
      const r = await login(req, username, password);
      return J({ user: me(r.user) }, 200, { 'set-cookie': r.cookie });
    }
    if (a === 'cron' && b === 'daily') {
      // Vercel Cron calls this once a day with "Authorization: Bearer <CRON_SECRET>"
      const want = process.env.CRON_SECRET || '', got = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!want || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) throw new HubError(401, 'unauthorized');
      return J(await pool.dailyMaintenance());
    }
    if (a === 'logout' && req.method === 'POST') return J({ ok: true }, 200, { 'set-cookie': logoutCookie(req) });
    const auth = await authenticate(req);
    if (auth.via !== 'cookie' && !(a === 'state' || a === 'me')) { /* tokens may also manage themselves */ }
    const u = auth.user;

    if (a === 'me') return J({ user: me(u), used_today: await pool.userDayCount(u.id) });

    if (a === 'state' && req.method === 'GET') {
      const mine = { user: me(u), used_today: await pool.userDayCount(u.id), tokens: (await q(`SELECT ${pool.TOKEN_COLS} FROM tokens t WHERE t.user_id=$1 ORDER BY t.id`, [u.id])).map((t) => ({ ...t, created_at: new Date(t.created_at).toISOString(), last_used_at: t.last_used_at ? new Date(t.last_used_at).getTime() / 1000 : null })),
        my_keys: (await q('SELECT id, gmail, label, tail, status, enabled, shared FROM keys WHERE owner_user_id=$1 ORDER BY id', [u.id])),
        my_detail: await pool.userDetail(u.id, u.role === 'admin'), availability: await pool.publicStatus(u), wallet: await pool.wallet(u), base_url: originOf(req) };
      if (u.role === 'admin') { mine.admin = await pool.adminState(); mine.usage = await pool.usageReport(); }
      return J(mine);
    }
    if (a === 'logs' && req.method === 'GET') {
      needAdmin(auth);
      return J({ rows: await pool.requestLog({ errorsOnly: new URL(req.url).searchParams.get('errors') === '1' }) });
    }
    if (a === 'usage' && b === 'csv' && req.method === 'GET') {
      needAdmin(auth);
      const days = Math.min(Math.max(parseInt(new URL(req.url).searchParams.get('days'), 10) || 30, 1), 366);
      const rows = await q(`SELECT (x.ts AT TIME ZONE 'Asia/Dhaka')::date::text AS day, u.username, x.model, k.tail, x.source,
          count(*)::int AS requests, COALESCE(sum(x.total_tokens),0)::bigint AS tokens
        FROM usage x LEFT JOIN users u ON u.id = x.user_id LEFT JOIN keys k ON k.id = x.key_id
        WHERE x.outcome = 'ok' AND x.ts > now() - make_interval(days => $1::int)
        GROUP BY 1,2,3,4,5 ORDER BY 1 DESC, 2, 3`, [days]);
      const cell = (v) => { const t = String(v ?? ''); return /[",\n]/.test(t) || /^[=+\-@]/.test(t) ? '"' + t.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1") + '"' : t; };
      const csv = ['day,user,model,key,source,requests,tokens', ...rows.map((r) => [r.day, r.username, r.model, r.tail ? '…' + r.tail : '', r.source, r.requests, r.tokens].map(cell).join(','))].join('\n');
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="hub-usage-${days}d.csv"` } });
    }
    if (a === 'usage' && b === 'detail' && req.method === 'POST') {
      needAdmin(auth); const { id } = await body(req); return J(await pool.userDetail(int(id)));
    }

    if (req.method !== 'POST') throw new HubError(404, 'not found');
    const d = await body(req);

    if (a === 'chat') {
      const msgs = Array.isArray(d.messages) ? d.messages.slice(-40) : [];
      if (!msgs.length) throw new HubError(400, 'type a message');
      const contents = msgs.map((m) => ({ role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 30000) }] }));
      const models = !d.model || d.model === 'auto' ? await textModels() : [String(d.model)];
      const r = await pool.generate({ user: u, tokenId: null, models, auto: !d.model || d.model === 'auto', body: { contents } });
      if (r.status !== 200) return J({ error: (r.json && r.json.error && r.json.error.message) || 'request refused' }, r.status);
      return J({ text: textOf(r.json), hub: r.json._hub });
    }
    if (a === 'password') {
      if (!verifyPassword(String(d.old || ''), u.pass_hash)) throw new HubError(403, 'current password is wrong');
      if (String(d.new || '').length < 8) throw new HubError(400, 'new password must be at least 10 characters');
      const [nu] = await q('UPDATE users SET pass_hash=$1, session_ver = session_ver + 1 WHERE id=$2 RETURNING *', [hashPassword(d.new), u.id]);
      return J({ ok: true }, 200, { 'set-cookie': sessionCookie(req, nu) }); // this browser stays signed in, all others are signed out
    }
    if (a === 'token' && b === 'create') {
      let uid = u.id;
      if (d.user_id && int(d.user_id) !== u.id) { needAdmin(auth); uid = int(d.user_id); }
      const name = String(d.name || '').trim().slice(0, 40) || 'agent';
      const [{ n }] = await q('SELECT count(*)::int AS n FROM tokens WHERE user_id=$1', [uid]);
      if (n >= 20) throw new HubError(400, 'too many API keys for this user (max 20)');
      const t = newToken(), R = tokenRules(d);
      await q(`INSERT INTO tokens(user_id, name, token_hash, tail, daily_limit, rpm_limit, kinds, max_output, allowed_ips, guard_ips, expires_at)
               VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [uid, name, sha256(t), t.slice(-4), R.daily_limit, R.rpm_limit, R.kinds, R.max_output, R.allowed_ips, R.guard_ips, R.expires_at]);
      return J({ token: t, name });
    }
    if (a === 'token' && ['update', 'pause', 'resume', 'rotate'].includes(b)) {
      const id = int(d.id);
      const [t] = await q('SELECT * FROM tokens WHERE id=$1', [id]);
      if (!t || (t.user_id !== u.id && u.role !== 'admin')) throw new HubError(404, 'not found');
      if (b === 'pause') { await q(`UPDATE tokens SET enabled=false, paused_reason='paused by its owner' WHERE id=$1`, [id]); return J({ ok: true }); }
      if (b === 'resume') { await q(`UPDATE tokens SET enabled=true, paused_reason=NULL WHERE id=$1`, [id]); await q('DELETE FROM token_ips WHERE token_id=$1', [id]); return J({ ok: true }); }
      if (b === 'rotate') {
        // a fresh secret for the same key: the old one stops working at once, rules and history stay
        const nt = newToken();
        await q(`UPDATE tokens SET token_hash=$2, tail=$3, enabled=true, paused_reason=NULL WHERE id=$1`, [id, sha256(nt), nt.slice(-4)]);
        await q('DELETE FROM token_ips WHERE token_id=$1', [id]);
        await pool.logEvent('key_rotated', `${t.name} (…${t.tail} → …${nt.slice(-4)})`);
        return J({ token: nt, name: t.name });
      }
      const R = tokenRules(d);
      await q(`UPDATE tokens SET name=$2, daily_limit=$3, rpm_limit=$4, kinds=$5, max_output=$6, allowed_ips=$7, guard_ips=$8,
               expires_at = CASE WHEN $10::boolean THEN $9::timestamptz ELSE expires_at END WHERE id=$1`,
        [id, String(d.name || t.name).trim().slice(0, 40) || t.name, R.daily_limit, R.rpm_limit, R.kinds, R.max_output, R.allowed_ips, R.guard_ips, R.expires_at, d.expires_days !== undefined]);
      return J({ ok: true });
    }
    if (a === 'token' && b === 'delete') {
      const id = int(d.id);
      const [t] = await q('SELECT user_id FROM tokens WHERE id=$1', [id]);
      if (!t || (t.user_id !== u.id && u.role !== 'admin')) throw new HubError(404, 'not found');
      await q('DELETE FROM tokens WHERE id=$1', [id]);
      return J({ ok: true });
    }
    if (a === 'contribute') {
      if (b === 'add') { const r = await pool.addKey({ gmail: d.gmail, label: d.label, key: d.key, ownerUserId: u.id, shared: !!d.share }); return J(r); }
      if (b === 'share') {
        const r = await q('UPDATE keys SET shared=$1 WHERE id=$2 AND owner_user_id=$3 RETURNING id', [!!d.shared, int(d.id), u.id]);
        if (!r.length) throw new HubError(404, 'not found'); return J({ ok: true });
      }
      if (b === 'delete') {
        const id = int(d.id); const r = await q('DELETE FROM keys WHERE id=$1 AND owner_user_id=$2 RETURNING id', [id, u.id]);
        if (!r.length) throw new HubError(404, 'not found'); return J({ ok: true });
      }
    }

    if (a === 'admin') {
      needAdmin(auth);
      if (b === 'users.create') {
        const name = String(d.username || '').trim();
        if (!/^[A-Za-z0-9_.\-]{3,32}$/.test(name)) throw new HubError(400, 'username: 3-32 letters, digits, . _ -');
        if (String(d.password || '').length < 10) throw new HubError(400, 'password must be at least 10 characters');
        const role = d.role === 'admin' ? 'admin' : 'user';
        const lim = Math.max(0, parseInt(d.daily_limit, 10) || 0);
        const rpm = d.rpm_limit === undefined ? 30 : Math.max(0, parseInt(d.rpm_limit, 10) || 0);
        try { await q('INSERT INTO users(username, username_norm, pass_hash, role, daily_limit, rpm_limit) VALUES($1,$2,$3,$4,$5,$6)', [name, name.toLowerCase(), hashPassword(d.password), role, lim, rpm]); }
        catch (e) { if (/unique|duplicate/i.test(String(e.message))) throw new HubError(409, 'that username already exists'); throw e; }
        await pool.logEvent('user_created', name);
        return J({ ok: true });
      }
      if (b === 'users.update') {
        const id = int(d.id);
        if (d.daily_limit !== undefined) await q('UPDATE users SET daily_limit=$1 WHERE id=$2', [Math.max(0, parseInt(d.daily_limit, 10) || 0), id]);
        if (d.enabled !== undefined) { if (id === u.id && !d.enabled) throw new HubError(400, 'you cannot turn yourself off'); await q('UPDATE users SET enabled=$1 WHERE id=$2', [!!d.enabled, id]); }
        if (d.rpm_limit !== undefined) await q('UPDATE users SET rpm_limit=$1 WHERE id=$2', [Math.max(0, parseInt(d.rpm_limit, 10) || 0), id]);
        if (d.password) { if (String(d.password).length < 10) throw new HubError(400, 'password must be at least 10 characters'); await q('UPDATE users SET pass_hash=$1, session_ver = session_ver + 1 WHERE id=$2', [hashPassword(d.password), id]); }
        return J({ ok: true });
      }
      if (b === 'users.delete') {
        const id = int(d.id); if (id === u.id) throw new HubError(400, 'you cannot delete yourself');
        await q('DELETE FROM users WHERE id=$1', [id]); await pool.logEvent('user_deleted', String(id)); return J({ ok: true });
      }
      if (b === 'keys.add') return J(await pool.addKey({ gmail: d.gmail, label: d.label, key: d.key }));
      if (b === 'keys.update') {
        const id = int(d.id);
        if (d.gmail !== undefined) {
          const { normalizeGmail } = await import('./gemini.js'); const raw = String(d.gmail || '').trim(); const gn = raw ? normalizeGmail(raw) : '';
          if (raw && !gn) throw new HubError(400, 'that does not look like an email address (or leave it empty)');
          await q('UPDATE keys SET gmail=$1, gmail_norm=$2 WHERE id=$3', [raw, gn, id]);
        }
        if (d.label !== undefined) await q('UPDATE keys SET label=$1 WHERE id=$2', [String(d.label).trim().slice(0, 60), id]);
        if (d.enabled !== undefined) await q('UPDATE keys SET enabled=$1 WHERE id=$2', [!!d.enabled, id]);
        return J({ ok: true });
      }
      if (b === 'keys.replace') { await pool.replaceKey(int(d.id), d.key); return J({ ok: true }); }
      if (b === 'keys.delete') { await q('DELETE FROM keys WHERE id=$1', [int(d.id)]); await pool.logEvent('key_deleted', String(d.id)); return J({ ok: true }); }
      if (b === 'keys.probe') return J({ results: await pool.probeKey(int(d.id)) });
      if (b === 'models.save') {
        const name = String(d.name || '').trim();
        if (!/^[A-Za-z0-9_.\-]{3,80}$/.test(name)) throw new HubError(400, 'bad model name');
        await q(`INSERT INTO models(name, kind, rpd, rpm, enabled) VALUES($1,$2,$3,$4,$5) ON CONFLICT (name) DO UPDATE SET kind=$2, rpd=$3, rpm=$4, enabled=$5, dead_until=NULL`,
          [name, ['tts', 'embed'].includes(d.kind) ? d.kind : 'text', Math.max(0, parseInt(d.rpd, 10) || 0), Math.max(0, parseInt(d.rpm, 10) || 0), d.enabled !== false]);
        return J({ ok: true });
      }
      if (b === 'models.discover') return J({ models: await pool.discoverModels() });
      if (b === 'models.delete') { await q('DELETE FROM models WHERE name=$1', [String(d.name)]); return J({ ok: true }); }
    }
    throw new HubError(404, 'not found');
  } catch (e) { return fail(e); }
}

/* ---------------- script API: /v1/... (Bearer token) ---------------- */
export async function v1(req, parts) {
  if (parts[0] === 'help' || parts[0] === 'guide') return new Response(guide(originOf(req)), { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
  if (parts[0] === 'chat' && parts[1] === 'completions') return openaiChat(req);
  if (parts[0] === 'embeddings') return openaiEmbed(req);
  if (parts[0] === 'audio' && parts[1] === 'speech') return openaiSpeech(req);
  try {
    const auth = await authenticate(req);
    if (auth.via !== 'token') throw new HubError(401, 'use an API key (Authorization: Bearer hub_...)');
    const [a, b, c] = parts;
    if (a === 'status' && req.method === 'GET') {
      const w = await pool.wallet(auth.user);
      return J({ ...(await pool.publicStatus(auth.user)), wallet: w, used_today: w.pool_used, daily_limit: auth.user.role === 'admin' ? null : auth.user.daily_limit });
    }
    if (a === 'models' && req.method === 'GET') {
      const ms = await pool.usableModels();
      return J({ object: 'list', data: [{ id: 'auto', object: 'model', owned_by: 'hub' }, ...ms.filter((m) => m.kind === 'text').map((m) => ({ id: m.name, object: 'model', owned_by: 'google' }))] });
    }
    if (req.method !== 'POST') throw new HubError(404, 'not found');
    const d = await body(req);
    const models = Array.isArray(d.models) ? d.models : d.model ? [d.model] : [];
    if (a === 'generate') {
      if (!models.length || !d.body || typeof d.body !== 'object') throw new HubError(400, 'send {"models": [...], "body": {...}}');
      const r = await pool.generate({ user: auth.user, tokenId: auth.tokenId, models, body: d.body });
      return J(r.json, r.status);
    }
    // lease mode hands out the real Gemini key, so it is for the admin's own scripts only
    if (a === 'lease' && !b) {
      if (process.env.ALLOW_LEASE !== '1') throw new HubError(403, 'lease mode is switched off on this hub (it would hand out a real key) — use /v1/generate');
      if (auth.user.role !== 'admin') throw new HubError(403, 'lease mode is for the admin only — use /v1/generate');
      return J(await pool.lease({ user: auth.user, tokenId: auth.tokenId, models, ttl: d.ttl }));
    }
    if (a === 'lease' && c === 'release') {
      if (auth.user.role !== 'admin') throw new HubError(403, 'admin only');
      return J(await pool.releaseLease({ user: auth.user, id: b, outcome: d.outcome, retry: d.retry_after, requests: d.requests }));
    }
    throw new HubError(404, 'not found');
  } catch (e) { return fail(e); }
}

/* ---------------- OpenAI-compatible: POST /v1/chat/completions ---------------- */
// Lets any OpenAI-style client (agents, CLIs, SDKs) use the hub: base URL = <site>/v1, API key = hub_...
// model "auto" (or a comma list) = try every text model in order. stream:true is answered as one SSE chunk.
const oaiErr = (status, message, code) => J({ error: { message, type: status === 429 ? 'rate_limit_exceeded' : status === 401 ? 'invalid_request_error' : 'api_error', code: code || null } }, status);
async function openaiChat(req) {
  try {
    if (req.method !== 'POST') return oaiErr(405, 'POST only');
    const auth = await authenticate(req);
    if (auth.via !== 'token') return oaiErr(401, 'use an API key: Authorization: Bearer hub_...');
    const d = await body(req);
    const all = await textModels();
    const models = !d.model || d.model === 'auto' ? all : String(d.model).split(',').map((x) => x.trim()).filter(Boolean);
    const sys = [], contents = [];
    for (const m of Array.isArray(d.messages) ? d.messages : []) {
      const text = typeof m.content === 'string' ? m.content : Array.isArray(m.content) ? m.content.map((p) => (p && p.text) || '').join('') : '';
      if (m.role === 'system' || m.role === 'developer') sys.push(text);
      else contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text }] });
    }
    if (!contents.length) return oaiErr(400, 'messages is empty');
    const gbody = { contents };
    if (sys.length) gbody.systemInstruction = { parts: [{ text: sys.join('\n\n') }] };
    const gc = {}, mt = d.max_completion_tokens ?? d.max_tokens;
    if (d.temperature != null) gc.temperature = d.temperature;
    if (d.top_p != null) gc.topP = d.top_p;
    if (mt) gc.maxOutputTokens = mt;
    if (d.stop) gc.stopSequences = [].concat(d.stop);
    if (Object.keys(gc).length) gbody.generationConfig = gc;
    const r = await pool.generate({ user: auth.user, tokenId: auth.tokenId, models, auto: !d.model || d.model === 'auto', body: gbody });
    if (r.status !== 200) return oaiErr(r.status, (r.json && r.json.error && r.json.error.message) || 'request refused');
    const um = r.json.usageMetadata || {}, text = textOf(r.json), id = 'chatcmpl-' + Math.random().toString(36).slice(2), created = Math.floor(Date.now() / 1000), model = r.json._hub.model;
    const usage = { prompt_tokens: um.promptTokenCount || 0, completion_tokens: um.candidatesTokenCount || 0, total_tokens: um.totalTokenCount || 0 };
    if (d.stream) {
      const chunk = (delta, fin, extra = {}) => 'data: ' + JSON.stringify({ id, object: 'chat.completion.chunk', created, model, choices: [{ index: 0, delta, finish_reason: fin }], ...extra }) + '\n\n';
      const sse = chunk({ role: 'assistant', content: text }, null) + chunk({}, 'stop', { usage }) + 'data: [DONE]\n\n';
      return new Response(sse, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } });
    }
    return J({ id, object: 'chat.completion', created, model, choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }], usage, hub: r.json._hub });
  } catch (e) {
    if (e instanceof HubError) { const res = oaiErr(e.status, e.message); for (const [k, v] of Object.entries(retryAfter(e.extra))) res.headers.set(k, v); return res; }
    console.error(e); return oaiErr(500, 'internal error');
  }
}

/* ---------------- Gemini-compatible: /v1beta/models/<model>:generateContent ---------------- */
// Lets the Google Gemini SDKs / CLIs use the hub: base URL = <site>, API key = hub_... (sent as x-goog-api-key).
const GSTATUS = { 400: 'INVALID_ARGUMENT', 401: 'UNAUTHENTICATED', 403: 'PERMISSION_DENIED', 404: 'NOT_FOUND', 429: 'RESOURCE_EXHAUSTED', 503: 'UNAVAILABLE' };
const gErr = (status, message, extra = {}) => J({ error: { code: status, message, status: GSTATUS[status] || 'INTERNAL' } }, status, retryAfter(extra));
export async function gem(req, parts) {
  try {
    const auth = await authenticate(req);
    if (auth.via !== 'token') return gErr(401, 'send your hub API key as x-goog-api-key');
    if (parts[0] !== 'models') return gErr(404, 'not found');
    if (parts.length === 1 && req.method === 'GET') {
      const ms = await pool.usableModels();
      return J({ models: ms.map((m) => ({ name: 'models/' + m.name, displayName: m.name, supportedGenerationMethods: ['generateContent', 'streamGenerateContent'] })) });
    }
    const [model, method] = decodeURIComponent(parts.slice(1).join('/')).split(':');
    if (req.method === 'GET' && !method) {
      const ms = await pool.usableModels();
      // any name is accepted: unknown models are served by the hub's own models of the same kind
      const known = ms.find((m) => m.name === model);
      const methods = (known ? known.kind : /embed/.test(model) ? 'embed' : 'text') === 'embed' ? ['embedContent', 'batchEmbedContents'] : ['generateContent', 'streamGenerateContent', 'countTokens'];
      return J({ name: 'models/' + model, displayName: model, inputTokenLimit: 1048576, outputTokenLimit: 65536, supportedGenerationMethods: methods });
    }
    const OK = ['generateContent', 'streamGenerateContent', 'embedContent', 'batchEmbedContents', 'countTokens'];
    if (req.method !== 'POST' || !OK.includes(method)) return gErr(404, 'offered methods: ' + OK.join(', '));
    const d = await body(req);
    const r = await pool.generate({ user: auth.user, tokenId: auth.tokenId, models: [model], body: d, method: method === 'streamGenerateContent' ? 'generateContent' : method });
    if (r.status !== 200) return J(r.json, r.status);
    delete r.json._hub;
    if (method === 'streamGenerateContent') {
      if (new URL(req.url).searchParams.get('alt') === 'sse') return new Response('data: ' + JSON.stringify(r.json) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } });
      return J([r.json]);
    }
    return J(r.json);
  } catch (e) {
    if (e instanceof HubError) return gErr(e.status, e.message, e.extra);
    console.error(e); return gErr(500, 'internal error');
  }
}

/* ---------------- a plain-text guide that AI agents can read ---------------- */
function guide(base) {
  return `# Gemini Key Hub — guide for scripts and AI agents

You were given a hub API key (starts with \`hub_\`). It is NOT a Google key. The hub keeps the real Gemini keys hidden,
picks a free key for every request, and moves to the next key or model when one runs out.

## 1. Check what works right now (do this first)
GET ${base}/v1/status   (header: Authorization: Bearer hub_...)
-> for every model: ready (free keys now), working (true/false), next_available_at; plus your wallet:
   pool_used / pool_limit / pool_left today, own_used (requests on keys you contributed — not limited).

## 2. Call a model — pick ONE of these three styles
a) Hub style (fallback across several models):
   POST ${base}/v1/generate  {"models": ["model-a", "model-b"], "body": <Gemini generateContent body>}
b) OpenAI style (most agent tools/SDKs): base_url = ${base}/v1 , api_key = hub_... , model = "auto" or a model name
   POST ${base}/v1/chat/completions   ("auto" tries every text model in order)
c) Gemini style (Google SDKs/CLIs): base URL ${base} , key = hub_... in header x-goog-api-key
   POST ${base}/v1beta/models/<model>:generateContent

## 3. What errors mean
- Any model name is accepted. If the hub does not run that model (e.g. gemini-2.5-pro, gpt-4o), it answers with its
  own models of the same kind (text / voice / embeddings). _hub.model (or modelVersion) says which one replied.
- Gemini-style tools: base URL ${base}, key in x-goog-api-key or ?key=hub_... . OpenAI-style: base URL ${base}/v1.
- The hub already falls back by itself: other keys, other models of the same kind, spare models from Google,
  and short waits. Check _hub.model in the answer to see which model replied.
- 503 = nothing at all answered within ~50 s. Wait Retry-After seconds, then send again. Do not retry in a tight loop.
- 429 = your daily pool limit is used up (resets_at). Keys you contributed yourself still work.
- 400 = your request body is wrong (not the key's fault).

## Also offered
- Embeddings: POST ${base}/v1/embeddings (OpenAI style) or /v1beta/models/<model>:embedContent / :batchEmbedContents
- Voice (text to speech): POST ${base}/v1/audio/speech {"input": "text", "voice": "Kore"} -> audio/wav (Gemini voices: Kore, Puck, Charon, Zephyr, ...)
- 401 = the hub API key is wrong or was revoked.

## Rules
One request uses one key at a time; the hub rotates keys automatically (least recently used first, used-up keys last).
Each request must finish within ~60 s. Streaming is answered in one piece.
`;
}

/* ---------------- OpenAI-compatible embeddings & speech ---------------- */
async function modelsOfKind(kind) { return (await pool.usableModels()).filter((m) => m.kind === kind).map((m) => m.name); }
async function tokenAuth(req) {
  if (req.method !== 'POST') throw new HubError(405, 'POST only');
  const auth = await authenticate(req);
  if (auth.via !== 'token') throw new HubError(401, 'use an API key: Authorization: Bearer hub_...');
  return auth;
}
function oaiCatch(e) {
  if (e instanceof HubError) { const res = oaiErr(e.status, e.message); for (const [k, v] of Object.entries(retryAfter(e.extra))) res.headers.set(k, v); return res; }
  console.error(e); return oaiErr(500, 'internal error');
}
async function openaiEmbed(req) {
  try {
    const auth = await tokenAuth(req);
    const d = await body(req);
    const inputs = (Array.isArray(d.input) ? d.input : [d.input]).map((x) => String(x ?? '')).slice(0, 100);
    if (!inputs.length || !inputs[0]) return oaiErr(400, 'input is empty');
    const all = await modelsOfKind('embed');
    const models = !d.model || d.model === 'auto' ? all : [String(d.model)];
    if (!models.length) return oaiErr(400, 'no embedding model is set up on this hub');
    let r;
    for (const m of models) { // the request body names the model, so try them one at a time
      try { r = await pool.generate({ user: auth.user, tokenId: auth.tokenId, models: [m], method: 'batchEmbedContents', body: { requests: inputs.map((text) => ({ model: 'models/' + m, content: { parts: [{ text }] } })) } }); break; }
      catch (e) { if (!(e instanceof HubError) || e.status !== 503 || m === models.at(-1)) throw e; }
    }
    if (r.status !== 200) return oaiErr(r.status, (r.json && r.json.error && r.json.error.message) || 'request refused');
    const embs = r.json.embeddings || [];
    return J({ object: 'list', model: r.json._hub.model, data: embs.map((e, i) => ({ object: 'embedding', index: i, embedding: e.values || [] })), usage: { prompt_tokens: 0, total_tokens: 0 } });
  } catch (e) { return oaiCatch(e); }
}
// OpenAI voices do not exist in Gemini; any unknown voice name falls back to Kore.
const GEMINI_VOICES = ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus', 'Aoede', 'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba', 'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar', 'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird', 'Zubenelgenubi', 'Vindemiatrix', 'Sadachbia', 'Sadaltager', 'Sulafat'];
async function openaiSpeech(req) {
  try {
    const auth = await tokenAuth(req);
    const d = await body(req);
    const text = String(d.input || '').slice(0, 20000);
    if (!text.trim()) return oaiErr(400, 'input is empty');
    const all = await modelsOfKind('tts');
    const models = !d.model || d.model === 'auto' || /^tts-|^gpt-/.test(d.model) ? all : [String(d.model)];
    if (!models.length) return oaiErr(400, 'no voice (tts) model is set up on this hub');
    const voice = GEMINI_VOICES.find((v) => v.toLowerCase() === String(d.voice || '').toLowerCase()) || 'Kore';
    const prompt = d.instructions ? `${d.instructions}: ${text}` : text;
    const r = await pool.generate({ user: auth.user, tokenId: auth.tokenId, models, auto: models === all, body: { contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } } });
    if (r.status !== 200) return oaiErr(r.status, (r.json && r.json.error && r.json.error.message) || 'request refused');
    const part = ((r.json.candidates || [])[0] || {}).content?.parts?.find((p) => p.inlineData);
    if (!part) return oaiErr(502, 'the model returned no audio');
    const rate = +((part.inlineData.mimeType || '').match(/rate=(\d+)/) || [])[1] || 24000;
    return streamed(pcmToWav(part.inlineData.data, rate), 200, { 'content-type': 'audio/wav', 'x-hub-model': r.json._hub.model, 'x-hub-voice': voice });
  } catch (e) { return oaiCatch(e); }
}
