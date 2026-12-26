import { q } from './db.js';
import { authenticate, checkOrigin, login, logoutCookie, sessionCookie } from './auth.js';
import { hashPassword, verifyPassword, sha256, newToken, encrypt, decrypt } from './crypto.js';
import { pcmToWav, startUpload, sendChunk, fileInfo } from './gemini.js';
import { builtin, LIMITS } from './providers.js';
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
const int = (v) => { const n = typeof v === 'number' || (typeof v === 'string' && /^\s*\d+\s*$/.test(v)) ? Number(v) : NaN; if (!Number.isInteger(n) || n < 1 || n > 2147483647) throw new HubError(400, 'bad id'); return n; };
const me = (u) => ({ id: u.id, username: u.username, role: u.role, daily_limit: u.daily_limit });
const textOf = (j) => ((j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map((p) => p.text || '').join('');
async function textModels() { return (await pool.usableModels()).filter((m) => m.kind === 'text').map((m) => m.name); }
// "auto" = Gemini first, other providers when Gemini is used up; "best" = the strongest model first
const isAlias = (m) => !m || m === 'auto' || m === 'best';
const CHUNK = 14 * 262144; // 3.5 MB: one upload piece per request (the platform caps a request at 4.5 MB)
const slug = (x) => String(x).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '');
const originOf = (req) => { const h = req.headers.get('x-forwarded-host') || req.headers.get('host'); const pr = req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', ''); return `${pr}://${h}`; };

/* ---------------- web page API: /api/... ---------------- */

// The rules an owner can put on one API key. Everything is optional; 0 / empty = no extra rule.
// every new API key says who it is for: an existing project of its owner, or a new one made on the spot
async function projectFor(uid, d) {
  if (d.project_id) {
    const [p] = await q('SELECT id FROM projects WHERE id=$1 AND user_id=$2', [int(d.project_id), uid]);
    if (!p) throw new HubError(404, 'no such project');
    return p.id;
  }
  const name = String(d.project || '').trim().slice(0, 60);
  if (!name) throw new HubError(400, 'say who this key is for: pick a project or type a new project name');
  const [have] = await q('SELECT id FROM projects WHERE user_id=$1 AND lower(name)=lower($2)', [uid, name]);
  if (!have) {
    const [{ n }] = await q('SELECT count(*)::int AS n FROM projects WHERE user_id=$1', [uid]);
    if (n >= 200) throw new HubError(400, 'too many projects for this user (max 200)');
  }
  const [p] = await q('INSERT INTO projects(user_id, name, person, note) VALUES($1,$2,$3,$4) ON CONFLICT (user_id, lower(name)) DO UPDATE SET name=projects.name RETURNING id',
    [uid, name, String(d.person || '').trim().slice(0, 60), String(d.project_note || '').trim().slice(0, 300)]);
  return p.id;
}
// which sections (providers) a key may use: '' = all of them, also ones added later
async function sectionList(v) {
  if (v === undefined || v === null || v === '' || v === 'all') return '';
  const want = [...new Set([].concat(v).map(String).filter(Boolean))];
  if (!want.length) throw new HubError(400, 'pick at least one section for this key');
  const known = new Set((await q('SELECT id FROM providers')).map((r) => r.id));
  const bad = want.filter((x) => !known.has(x));
  if (bad.length) throw new HubError(400, 'unknown section: ' + bad.join(', '));
  return want.join(',');
}
const intOrNull = (v) => (v === '' || v === null || v === undefined ? null : Math.max(0, Math.min(parseInt(v, 10) || 0, 1e9)) || null);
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
    // hub API keys are for /v1 and /v1beta only: on /api they could lift their own rules, make keys or use the web chat
    if (auth.via !== 'cookie' && a !== 'me') throw new HubError(403, 'API keys work on /v1 and /v1beta only: use the web page for this');
    const u = auth.user;

    if (a === 'me') return J({ user: me(u), used_today: await pool.userDayCount(u.id) });

    if (a === 'state' && req.method === 'GET') {
      const isA = u.role === 'admin', pid = isA ? null : u.id;
      // one round of parallel queries; adminState() is shared by the availability view and the admin view
      const [used_today, toks, my_keys, my_detail, st, wallet, projects, unassigned, usage, capacity] = await Promise.all([
        pool.userDayCount(u.id), q(`SELECT ${pool.TOKEN_COLS} FROM tokens t WHERE t.user_id=$1 ORDER BY t.id`, [u.id]),
        q('SELECT id, gmail, label, tail, status, enabled, shared FROM keys WHERE owner_user_id=$1 ORDER BY id', [u.id]),
        pool.userDetail(u.id, isA), pool.adminState(), pool.wallet(u), pool.listProjects(pid), pool.unassignedUsage(pid),
        isA ? pool.usageReport() : null, isA ? pool.capacity() : null]);
      const mine = { user: me(u), used_today, tokens: toks.map((t) => ({ ...t, created_at: new Date(t.created_at).toISOString(), last_used_at: t.last_used_at ? new Date(t.last_used_at).getTime() / 1000 : null })), my_keys, my_detail,
        availability: await pool.publicStatus(u, null, st), wallet, base_url: originOf(req), projects, unassigned,
        sections: st.providers.map((p) => ({ id: p.id, name: p.name, enabled: p.enabled })) };
      if (isA) Object.assign(mine, { admin: st, usage, capacity });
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

    if (a === 'upload' && b === 'status' && req.method === 'GET') {
      const [up] = await q('SELECT * FROM uploads WHERE id=$1 AND user_id=$2', [String(new URL(req.url).searchParams.get('id') || ''), u.id]);
      if (!up) throw new HubError(404, 'unknown upload');
      if (up.file_name && up.state !== 'ACTIVE' && up.state !== 'FAILED') {
        const [k] = await q('SELECT secret FROM keys WHERE id=$1', [up.key_id]);
        const f = k ? await fileInfo(decrypt(k.secret), up.file_name) : null;
        if (f && f.state && f.state !== up.state) { up.state = f.state; await q('UPDATE uploads SET state=$2 WHERE id=$1', [up.id, f.state]); }
      }
      return J({ state: up.state, received: +up.received, size: +up.size });
    }
    if (a === 'upload' && b === 'chunk' && req.method === 'POST') {
      const sp = new URL(req.url).searchParams, id = String(sp.get('id') || ''), offset = parseInt(sp.get('offset'), 10);
      const [up] = await q('SELECT * FROM uploads WHERE id=$1 AND user_id=$2', [id, u.id]);
      if (!up) throw new HubError(404, 'unknown upload');
      if (offset !== +up.received) throw new HubError(409, 'pieces arrived out of order', { received: +up.received });
      const buf = Buffer.from(await req.arrayBuffer());
      const last = offset + buf.length >= +up.size;
      if (!buf.length || buf.length > CHUNK || (!last && buf.length % 262144)) throw new HubError(400, 'bad piece size');
      const [k] = await q('SELECT secret FROM keys WHERE id=$1', [up.key_id]);
      if (!k) throw new HubError(410, 'the key that holds this upload was removed — attach the file again');
      const r = await sendChunk(decrypt(k.secret), decrypt(up.url), buf, offset, last);
      if (r.status !== 200) throw new HubError(502, 'Google did not take this piece — try again');
      if (last) {
        const f = (r.json && r.json.file) || {};
        await q('UPDATE uploads SET received=$2, file_name=$3, file_uri=$4, state=$5 WHERE id=$1', [id, offset + buf.length, f.name || null, f.uri || null, f.state || 'PROCESSING']);
        return J({ done: true, state: f.state || 'PROCESSING' });
      }
      await q('UPDATE uploads SET received=$2 WHERE id=$1', [id, offset + buf.length]);
      return J({ done: false, received: offset + buf.length });
    }
    if (req.method !== 'POST') throw new HubError(404, 'not found');
    const d = await body(req);

    if (a === 'upload' && b === 'start') {
      const size = parseInt(d.size, 10), mime = String(d.mime || '');
      if (!(size > 0 && size <= 2e9)) throw new HubError(400, 'the file is empty or bigger than 2 GB');
      if (!/^(video|audio|image)\/[\w.+-]+$|^application\/pdf$|^text\/[\w.+-]+$/.test(mime)) throw new HubError(400, 'Gemini cannot read this kind of file');
      const [k] = await q(`SELECT * FROM keys WHERE provider='gemini' AND enabled AND status='ok' AND (shared OR owner_user_id=$1)
        ORDER BY (owner_user_id = $1) DESC NULLS LAST, last_used_at ASC NULLS FIRST LIMIT 1`, [u.id]);
      if (!k) throw new HubError(503, 'no Gemini key is free to take the file');
      const url = await startUpload(decrypt(k.secret), mime, size, d.name);
      if (!url) throw new HubError(502, 'Google did not accept the upload — try again');
      const id = crypto.randomUUID();
      await q('INSERT INTO uploads(id, user_id, key_id, url, mime, size, name) VALUES($1,$2,$3,$4,$5,$6,$7)', [id, u.id, k.id, encrypt(url), mime, size, String(d.name || '').slice(0, 120)]);
      return J({ id, chunk: CHUNK });
    }
    if (a === 'chat') {
      const msgs = Array.isArray(d.messages) ? d.messages.slice(-40) : [];
      if (!msgs.length) throw new HubError(400, 'type a message');
      // attachments: small files inline, big ones uploaded to Google first (then the same key must answer), YouTube links as they are
      let pin = null;
      const contents = [];
      for (const m of msgs) {
        const parts = [];
        for (const f of Array.isArray(m.files) ? m.files.slice(0, 6) : []) {
          if (f && f.upload) {
            const [up] = await q('SELECT * FROM uploads WHERE id=$1 AND user_id=$2', [String(f.upload), u.id]);
            if (!up || !up.file_uri) throw new HubError(400, 'that uploaded file is gone (files are kept 2 days) — attach it again');
            if (up.state === 'PROCESSING') throw new HubError(409, 'Google is still preparing the video — send again in a few seconds');
            parts.push({ fileData: { mimeType: up.mime, fileUri: up.file_uri } }); pin = up.key_id;
          } else if (f && /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(f.url || '')) parts.push({ fileData: { fileUri: String(f.url).slice(0, 300) } });
          else if (f && f.data && /^[\w.+-]+\/[\w.+-]+$/.test(f.mime || '')) parts.push({ inlineData: { mimeType: f.mime, data: String(f.data) } });
        }
        const text = String(m.text || '').slice(0, 30000);
        if (text || !parts.length) parts.push({ text: text || ' ' });
        contents.push({ role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user', parts });
      }
      const pick = String(d.model || 'auto');
      const models = isAlias(pick) ? await textModels() : [pick];
      const r = await pool.generate({ user: u, tokenId: null, models, auto: isAlias(pick), rank: pick === 'best' ? 'score' : null, pinKeyId: pin, body: { contents } });
      if (r.status !== 200) return J({ error: (r.json && r.json.error && r.json.error.message) || 'request refused' }, r.status);
      return J({ text: textOf(r.json), hub: r.json._hub });
    }
    if (a === 'password') {
      if (!verifyPassword(String(d.old || ''), u.pass_hash)) throw new HubError(403, 'current password is wrong');
      if (String(d.new || '').length < 8) throw new HubError(400, 'new password must be at least 8 characters');
      const [nu] = await q('UPDATE users SET pass_hash=$1, session_ver = session_ver + 1 WHERE id=$2 RETURNING *', [hashPassword(d.new), u.id]);
      return J({ ok: true }, 200, { 'set-cookie': sessionCookie(req, nu) }); // this browser stays signed in, all others are signed out
    }
    if (a === 'token' && b === 'create') {
      let uid = u.id;
      if (d.user_id && int(d.user_id) !== u.id) { needAdmin(auth); uid = int(d.user_id); }
      const name = String(d.name || '').trim().slice(0, 40) || 'agent';
      const [{ n }] = await q('SELECT count(*)::int AS n FROM tokens WHERE user_id=$1', [uid]);
      if (n >= 100) throw new HubError(400, 'too many API keys for this user (max 100)');
      const t = newToken(), R = tokenRules(d);
      const providers = await sectionList(d.providers);
      const pid = await projectFor(uid, d);
      await q(`INSERT INTO tokens(user_id, name, token_hash, tail, daily_limit, rpm_limit, kinds, max_output, allowed_ips, guard_ips, expires_at, project_id, providers)
               VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`, [uid, name, sha256(t), t.slice(-4), R.daily_limit, R.rpm_limit, R.kinds, R.max_output, R.allowed_ips, R.guard_ips, R.expires_at, pid, providers]);
      return J({ token: t, name, project_id: pid });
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
      const newSecs = d.providers !== undefined ? await sectionList(d.providers) : null;
      const newProj = d.project_id || d.project ? await projectFor(t.user_id, d) : null;
      await q(`UPDATE tokens SET name=$2, daily_limit=$3, rpm_limit=$4, kinds=$5, max_output=$6, allowed_ips=$7, guard_ips=$8,
               expires_at = CASE WHEN $10::boolean THEN $9::timestamptz ELSE expires_at END WHERE id=$1`,
        [id, String(d.name || t.name).trim().slice(0, 40) || t.name, R.daily_limit, R.rpm_limit, R.kinds, R.max_output, R.allowed_ips, R.guard_ips, R.expires_at, d.expires_days !== undefined]);
      if (newSecs !== null) await q('UPDATE tokens SET providers=$2 WHERE id=$1', [id, newSecs]);
      if (newProj) await q('UPDATE tokens SET project_id=$2 WHERE id=$1', [id, newProj]);
      return J({ ok: true });
    }
    if (a === 'project') {
      const own = async (id) => {
        const [p] = await q('SELECT * FROM projects WHERE id=$1', [int(id)]);
        if (!p || (p.user_id !== u.id && u.role !== 'admin')) throw new HubError(404, 'no such project');
        return p;
      };
      const clean = (v, n) => String(v || '').trim().slice(0, n);
      if (b === 'create' || b === 'update') {
        const name = clean(d.name, 60);
        if (!name) throw new HubError(400, 'give the project a name');
        const p = b === 'update' ? await own(d.id) : null;
        const uid = p ? p.user_id : u.id;
        const [dup] = await q('SELECT id FROM projects WHERE user_id=$1 AND lower(name)=lower($2) AND id <> $3', [uid, name, p ? p.id : 0]);
        if (dup) throw new HubError(409, 'a project with that name already exists');
        if (p) { await q('UPDATE projects SET name=$2, person=$3, note=$4 WHERE id=$1', [p.id, name, clean(d.person, 60), clean(d.note, 300)]); return J({ ok: true, id: p.id }); }
        const [{ n: pn }] = await q('SELECT count(*)::int AS n FROM projects WHERE user_id=$1', [uid]);
        if (pn >= 200) throw new HubError(400, 'too many projects for this user (max 200)');
        const [np] = await q('INSERT INTO projects(user_id, name, person, note) VALUES($1,$2,$3,$4) RETURNING id', [uid, name, clean(d.person, 60), clean(d.note, 300)]);
        await pool.logEvent('project_created', `${name} by ${u.username}`);
        return J({ ok: true, id: np.id });
      }
      if (b === 'delete') {
        const p = await own(d.id);
        const [{ n }] = await q('SELECT count(*)::int AS n FROM tokens WHERE project_id=$1', [p.id]);
        await q('DELETE FROM tokens WHERE project_id=$1', [p.id]); await q('DELETE FROM projects WHERE id=$1', [p.id]);
        await pool.logEvent('project_deleted', `${p.name} (${n} API keys removed) by ${u.username}`);
        return J({ ok: true, keys_removed: n });
      }
      if (b === 'detail') { const p = await own(d.id); return J({ project: { id: p.id, name: p.name, person: p.person, note: p.note }, ...(await pool.projectDetail(p.id, d.days)) }); }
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
      if (b === 'keys.add') return J(await pool.addKey({ gmail: d.gmail, label: d.label, key: d.key, provider: d.provider || 'gemini' }));
      if (b === 'providers.limits') {
        const per = d.per === 'key' ? 'key' : 'model';
        const blank = (v) => v === undefined || v === null || String(v).trim() === '';
        if (d.reset === true || d.reset === 'true' || (blank(d.rpd) && blank(d.rpm) && blank(d.tpd))) {
          // back to the built-in defaults; the catalog sync keeps them current again
          const L = LIMITS[String(d.id)] || { per, rpd: null, rpm: null, tpd: null };
          const r = await q('UPDATE providers SET rpd=$2, rpm=$3, tpd=$4, limit_per=$5, limits_custom=FALSE WHERE id=$1 RETURNING id', [String(d.id), L.rpd ?? null, L.rpm ?? null, L.tpd ?? null, L.per || per]);
          if (!r.length) throw new HubError(404, 'no such provider');
          return J({ ok: true, reset: true });
        }
        const r = await q('UPDATE providers SET rpd=$2, rpm=$3, tpd=$4, limit_per=$5, limits_custom=TRUE WHERE id=$1 RETURNING id', [String(d.id), intOrNull(d.rpd), intOrNull(d.rpm), intOrNull(d.tpd), per]);
        if (!r.length) throw new HubError(404, 'no such provider');
        await pool.logEvent('limits_changed', String(d.id));
        return J({ ok: true });
      }
      if (b === 'providers.toggle') {
        const r = await q('UPDATE providers SET enabled=$1 WHERE id=$2 RETURNING id', [!!d.enabled, String(d.id)]);
        if (!r.length) throw new HubError(404, 'no such provider');
        await pool.logEvent(d.enabled ? 'provider_on' : 'provider_off', String(d.id)); return J({ ok: true });
      }
      if (b === 'providers.save') {
        // the admin's own OpenAI-compatible provider: base URL + model ids (one per line: "model-id | label | image")
        const name = String(d.name || '').trim().slice(0, 40);
        const base = String(d.base_url || '').trim().replace(/\/+$/, '');
        if (!name) throw new HubError(400, 'give the provider a name');
        if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(:\d+)?(\/[\w.\-~/]*)?$/i.test(base)) throw new HubError(400, 'base URL must be a plain https:// address, e.g. https://api.example.com/v1');
        const id = d.id ? String(d.id) : slug(name).replace(/\./g, '-').slice(0, 24);
        if (!/^[a-z0-9-]{2,24}$/.test(id)) throw new HubError(400, 'use letters or digits in the name');
        const [ex] = await q('SELECT custom FROM providers WHERE id=$1', [id]);
        if ((ex && !ex.custom) || builtin(id)) throw new HubError(409, 'a built-in provider already uses that name');
        if (ex && !d.id) throw new HubError(409, 'a provider with that name already exists');
        const lines = String(d.models || '').split(/\n/).map((l) => l.split('|').map((x) => x.trim())).filter((l) => l[0]);
        if (!lines.length) throw new HubError(400, 'add at least one model id');
        if (lines.some((l) => !/^[\w.:/\-@]{1,120}$/.test(l[0]))) throw new HubError(400, 'a model id has odd characters');
        await q(`INSERT INTO providers(id, name, style, base_url, keyless, custom, note) VALUES($1,$2,'openai',$3,$4,TRUE,$5)
                 ON CONFLICT (id) DO UPDATE SET name=$2, base_url=$3, keyless=$4, note=$5`, [id, name, base, !!d.keyless, String(d.note || '').slice(0, 200)]);
        for (const [mid, label, extra] of lines)
          await q(`INSERT INTO models(name, kind, provider, upstream, caps, label, enabled) VALUES($1,'text',$2,$3,$4,$5,TRUE)
                   ON CONFLICT (name) DO UPDATE SET upstream=$3, caps=$4, label=$5`, [`${slug(mid.split('/').pop().replace(/:free$/, ''))}@${id}`, id, mid, /image|vision/i.test(extra || '') ? 'text,image' : 'text', (label || mid).slice(0, 60)]);
        if (d.keyless) await q(`INSERT INTO keys(gmail, gmail_norm, label, secret, key_hash, tail, provider) VALUES('', '', 'No key needed', $1, $2, '', $3) ON CONFLICT (key_hash) DO NOTHING`, [encrypt(''), sha256('keyless:' + id), id]);
        await pool.logEvent('provider_saved', name);
        return J({ ok: true, id });
      }
      if (b === 'providers.delete') {
        const id = String(d.id);
        const [p] = await q('SELECT custom FROM providers WHERE id=$1', [id]);
        if (!p) throw new HubError(404, 'no such provider');
        if (!p.custom) throw new HubError(400, 'built-in providers can be switched off, not deleted');
        await q('DELETE FROM keys WHERE provider=$1', [id]); await q('DELETE FROM models WHERE provider=$1', [id]); await q('DELETE FROM providers WHERE id=$1', [id]);
        // API keys limited to this section lose it; a key left with no section is paused (an empty list would mean "all sections")
        const rest = await q(`SELECT id FROM tokens WHERE $1 = ANY(string_to_array(providers, ','))`, [id]);
        await q(`UPDATE tokens SET providers = array_to_string(array_remove(string_to_array(providers, ','), $1), ',') WHERE $1 = ANY(string_to_array(providers, ','))`, [id]);
        await q(`UPDATE tokens SET enabled=false, paused_reason='its only section was deleted', providers='-' WHERE providers='' AND id = ANY($1::int[])`, [rest.map((r) => r.id)]);
        await pool.logEvent('provider_deleted', id); return J({ ok: true });
      }
      if (b === 'models.toggle') {
        const r = await q('UPDATE models SET enabled=$1, dead_until=NULL WHERE name=$2 RETURNING name', [!!d.enabled, String(d.name)]);
        if (!r.length) throw new HubError(404, 'no such model'); return J({ ok: true });
      }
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
        if (!/^[A-Za-z0-9_.\-@]{3,80}$/.test(name)) throw new HubError(400, 'bad model name');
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
  // Google's own v1 API path (newer Gemini SDKs default to it): /v1/models/<model>:<method> is the Gemini format
  if (parts[0] === 'models' && parts.length > 1 && decodeURIComponent(parts.slice(1).join('/')).includes(':')) return gem(req, parts);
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
      return J({ ...(await pool.publicStatus(auth.user, auth.tokenId)), wallet: w, used_today: w.pool_used, daily_limit: auth.user.role === 'admin' ? null : auth.user.daily_limit });
    }
    if (a === 'models' && req.method === 'GET') {
      const allowP = await pool.tokenSections(auth.tokenId);
      const ms = (await pool.usableModels()).filter((m) => !allowP || allowP.has(m.provider || 'gemini'));
      return J({ object: 'list', data: [{ id: 'auto', object: 'model', owned_by: 'hub' }, { id: 'best', object: 'model', owned_by: 'hub' },
        ...ms.filter((m) => m.kind === 'text').map((m) => ({ id: m.name, object: 'model', owned_by: m.provider === 'gemini' ? 'google' : m.provider, name: m.label || m.name, score: m.score }))] });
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
    const models = isAlias(d.model) ? all : String(d.model).split(',').map((x) => x.trim()).filter(Boolean);
    const sys = [], contents = [];
    for (const m of Array.isArray(d.messages) ? d.messages : []) {
      const parts = [];
      if (typeof m.content === 'string') parts.push({ text: m.content });
      else if (Array.isArray(m.content)) for (const p of m.content) {
        if (p && (p.type === 'text' || typeof p.text === 'string')) parts.push({ text: p.text || '' });
        else if (p && p.type === 'image_url') {
          const url = typeof p.image_url === 'string' ? p.image_url : (p.image_url && p.image_url.url) || '';
          const mm = /^data:([\w.+-]+\/[\w.+-]+);base64,(.+)$/s.exec(url);
          if (mm) parts.push({ inlineData: { mimeType: mm[1], data: mm[2] } });
        }
      }
      if (m.role === 'system' || m.role === 'developer') sys.push(parts.map((p) => p.text || '').join(''));
      else contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: parts.length ? parts : [{ text: '' }] });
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
    const r = await pool.generate({ user: auth.user, tokenId: auth.tokenId, models, auto: isAlias(d.model), rank: d.model === 'best' ? 'score' : null, body: gbody });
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
      const allowP = await pool.tokenSections(auth.tokenId);
      const ms = (await pool.usableModels()).filter((m) => !allowP || allowP.has(m.provider || 'gemini'));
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

## Models from other free providers
Besides Gemini the hub can use other free AI providers (NVIDIA, OpenRouter, Groq, OVHcloud, Kilo, ...). GET ${base}/v1/models
lists every model (names like kimi-k3.1-pro@nvidia). model "auto" = Gemini first, others when Gemini is used up;
model "best" = the strongest model first. Video, audio, files and tools always go to Gemini; pictures go to models that see images.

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
    const allowP = await pool.tokenSections(auth.tokenId);
    const all = (await pool.usableModels()).filter((m) => m.kind === 'embed' && (!allowP || allowP.has(m.provider || 'gemini'))).map((m) => m.name);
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
