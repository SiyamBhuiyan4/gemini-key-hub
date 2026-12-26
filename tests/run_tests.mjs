// End-to-end tests: real Next server + real PGlite database + a fake Gemini server (no real quota is used).
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const HUB = 'http://127.0.0.1:3101', MOCK = 'http://127.0.0.1:8791', OAI = 'http://127.0.0.1:8792';
const env = { ...process.env, PGLITE_DIR: 'memory', KEY_ENC_SECRET: 'test-enc-secret-0123456789', SESSION_SECRET: 'test-session-secret-0123456789',
  ADMIN_USERNAME: 'boss', ALLOW_LEASE: '1', HEDGE_MS: '1500', CRON_SECRET: 'test-cron-secret-0123456789', ADMIN_PASSWORD: 'boss-password-1', GEMINI_UPSTREAM: MOCK + '/v1beta/models', PORT: '3101', OPENAI_UPSTREAM: OAI + '/v1', DEFAULT_OFF_PROVIDERS: 'ovh,kilo' };
const procs = [];
const run = (cmd, args, o = {}) => { const p = spawn(cmd, args, { env, stdio: 'ignore', ...o }); procs.push(p); return p; };
let pass = 0, failn = 0;
const ok = (c, name, extra = '') => { if (c) { pass++; console.log('  ok   ' + name); } else { failn++; console.log('  FAIL ' + name + ' ' + extra); } };
const mk = (n) => 'AIzaMOCK' + n.repeat(20);

async function call(path, { method = 'GET', body, cookie, token, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['content-type'] = 'application/json';
  if (cookie) { h.cookie = cookie; if (!('origin' in h)) h.origin = HUB; } // browsers always send Origin
  if (token) h.authorization = 'Bearer ' + token;
  const r = await fetch(HUB + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  const raw = await r.text();
  let j = null; try { j = JSON.parse(raw); } catch {}
  return { s: r.status, j, raw, h: r.headers, setCookie: r.headers.get('set-cookie') };
}
const mock = (key, model, mode, retry) => fetch(MOCK + '/_control', { method: 'POST', body: JSON.stringify({ key, model, mode, retry }) });
const hits = async () => (await fetch(MOCK + '/_hits')).json();
const body = { contents: [{ parts: [{ text: 'hi' }] }] };

try {
  run('python3', ['tests/mock_gemini.py', '8791']);
  run('python3', ['tests/mock_openai.py', '8792']);
  run('node_modules/.bin/next', ['start', '-p', '3101']);
  for (let i = 0; i < 60; i++) { try { await fetch(HUB + '/api/me'); break; } catch { await sleep(500); } }

  console.log('login & guards');
  let r = await call('/api/state');
  ok(r.s === 401, 'no session -> 401');
  r = await call('/api/login', { method: 'POST', body: { username: 'boss', password: 'wrong' } });
  ok(r.s === 401, 'wrong password -> 401');
  r = await call('/api/login', { method: 'POST', body: { username: 'BOSS', password: 'boss-password-1' } });
  ok(r.s === 200 && r.j.user.role === 'admin', 'admin login (case-insensitive name)');
  const ck = r.setCookie.split(';')[0];
  ok(/HttpOnly/.test(r.setCookie) && /SameSite=Strict/.test(r.setCookie), 'cookie is HttpOnly + SameSite=Strict');
  r = await call('/api/admin/keys.add', { method: 'POST', body: { gmail: 'x@gmail.com', key: mk('Z') } });
  ok(r.s === 401, 'adding a key without session refused');
  r = await call('/api/admin/keys.add', { method: 'POST', cookie: ck, body: { gmail: 'x@gmail.com', key: mk('Z') }, headers: { origin: 'http://evil.example' } });
  ok(r.s === 403, 'cross-site Origin refused');
  r = await call('/api/admin/keys.add', { method: 'POST', cookie: ck, headers: { origin: undefined }, body: { gmail: 'x@gmail.com', key: mk('Z') } });
  r = await fetch(HUB + '/api/admin/keys.add', { method: 'POST', headers: { cookie: ck, 'content-type': 'application/json' }, body: '{}' });
  ok(r.status === 403, 'cookie POST without Origin refused (CSRF)');
  r = await fetch(HUB + '/');
  const csp = r.headers.get('content-security-policy') || '';
  ok(csp.includes("script-src 'self'") && csp.includes("frame-ancestors 'none'") && r.headers.get('x-frame-options') === 'DENY', 'security headers (CSP, no framing)');
  r = await call('/api/login', { method: 'POST', body: { username: 'nobody', password: 'whatever-123' } });
  ok(r.s === 401 && r.j.error === 'wrong username or password', 'unknown user gets the same answer as a wrong password');

  console.log('keys');
  const add = (g, k, label = '') => call('/api/admin/keys.add', { method: 'POST', cookie: ck, body: { gmail: g, key: k, label } });
  ok((await add('a.nika@gmail.com', mk('A'), 'A')).s === 200, 'add key A');
  ok((await add('rafi@gmail.com', mk('B'), 'B')).s === 200, 'add key B');
  ok((await add('mim@gmail.com', mk('C'), 'C')).s === 200, 'add key C');
  r = await add('', mk('Q'));
  ok(r.s === 200, 'Gmail is optional');
  await call('/api/admin/keys.delete', { method: 'POST', cookie: ck, body: { id: r.j.id } });
  ok((await add('not-an-email', mk('R'))).s === 400, 'a filled Gmail must look like an email');
  // (Google 'high demand' handling is tested in the 503 section below)
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'made-up-model', kind: 'embed' } });
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-embedding-001', kind: 'embed', enabled: false } });
  r = await add('', mk('S'));
  const ms = (await call("/api/state", { cookie: ck })).j;
  const mm = (n) => (ms.admin.models || []).find((m) => m.name === n);
  ok(r.s === 200 && mm('made-up-model') && !mm('made-up-model').enabled, 'a model Google does not offer is switched off');
  ok(mm('gemini-embedding-001') && mm('gemini-embedding-001').enabled, 'a kind with no working model gets one from Google');
  await call('/api/admin/models.delete', { method: 'POST', cookie: ck, body: { name: 'made-up-model' } });
  await call('/api/admin/keys.delete', { method: 'POST', cookie: ck, body: { id: r.j.id } });
  r = await add('anika+x@googlemail.com', mk('D'));
  ok(r.s === 200, 'same Gmail, different Google project: allowed (separate quota)');
  await call('/api/admin/keys.delete', { method: 'POST', cookie: ck, body: { id: r.j.id } });
  ok((await add('new@gmail.com', mk('A'))).s === 409, 'same key twice refused');
  ok((await add('bad@gmail.com', 'AIzaBAD' + 'X'.repeat(20))).s === 400, 'Google-rejected key refused');
  ok((await add('notmail', mk('E'))).s === 400, 'bad Gmail refused');
  await fetch(MOCK + '/_project', { method: 'POST', body: JSON.stringify({ key: mk('G'), project: mk('A') }) });
  r = await add('other@gmail.com', mk('G'));
  ok(r.s === 409 && /same Google project/.test(r.j.error) && /…AAAA/.test(r.j.error), 'key from the same Google project as A refused', JSON.stringify(r.j));
  ok(!JSON.stringify(await (await fetch(MOCK + '/v1beta/files', { headers: { 'x-goog-api-key': mk('A') } })).json()).includes('files/'), 'the check cleans up its marker file');

  console.log('users & tokens');
  const mkUser = (u, lim) => call('/api/admin/users.create', { method: 'POST', cookie: ck, body: { username: u, password: 'password-' + u, daily_limit: lim } });
  ok((await mkUser('alice', 3)).s === 200, 'create alice (limit 3)');
  ok((await mkUser('bob', 50)).s === 200, 'create bob');
  ok((await mkUser('alice', 3)).s === 409, 'duplicate username refused');
  const la = await call('/api/login', { method: 'POST', body: { username: 'alice', password: 'password-alice' } });
  const ckA = la.setCookie.split(';')[0];
  const lb = await call('/api/login', { method: 'POST', body: { username: 'bob', password: 'password-bob' } });
  const ckB = lb.setCookie.split(';')[0];
  const tA = (await call('/api/token/create', { method: 'POST', cookie: ckA, body: { name: 'voice-bot', project: 'Voice app' } })).j.token;
  const tB = (await call('/api/token/create', { method: 'POST', cookie: ckB, body: { name: 'bot', project: 'B bot' } })).j.token;
  r = await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'nobody' } });
  ok(r.s === 400 && /who this key is for/.test(r.j.error), 'a new API key must say who it is for (project)', JSON.stringify(r.j));
  const tAdmin = (await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'mine', project: 'Admin tools', person: 'boss' } })).j.token;
  ok(/^hub_/.test(tA), 'alice got an API key');
  r = await call('/v1/status', { token: 'hub_nonsense' });
  ok(r.s === 401, 'bad API key -> 401');
  r = await call('/api/admin/users.create', { method: 'POST', cookie: ckA, body: { username: 'evil', password: 'password-evil' } });
  ok(r.s === 403, 'normal user cannot create users');
  r = await call('/api/admin/keys.add', { method: 'POST', cookie: ckA, body: { gmail: 'q@gmail.com', key: mk('Q') } });
  ok(r.s === 403, 'normal user cannot add pool keys');

  console.log('generate, rotation, tokens, daily limit');
  const M = 'gemini-3.1-flash-lite';
  const gen = (t, models = [M]) => call('/v1/generate', { method: 'POST', token: t, body: { models, body } });
  const tails = [];
  for (let i = 0; i < 3; i++) { r = await gen(tA); ok(r.s === 200 && r.j.candidates, `alice call ${i + 1} ok`); tails.push(r.j._hub.key_tail); }
  ok(new Set(tails).size === 3, 'three calls used three different keys (rotation)', tails.join());
  ok(r.j._hub.tokens === 12, 'token count captured');
  r = await gen(tA);
  ok(r.s === 429 && /daily limit/.test(r.j.error) && r.j.resets_at, 'alice blocked at her daily limit', JSON.stringify(r.j));
  r = await gen(tA, ['no-such-model']);
  ok(r.s === 200 || r.s === 429, 'unknown model: served by a hub model (or 429 when the daily limit is used up)');
  r = await gen(tB, ['no-such-model']);
  ok(r.s === 200 && r.j._hub && r.j._hub.model !== 'no-such-model', 'unknown model -> answered by one of the hub\'s own models', JSON.stringify(r.j).slice(0, 160));

  console.log('usage report');
  r = await call('/api/state', { cookie: ck });
  const ua = r.j.usage.find((u) => u.username === 'alice');
  ok(ua.today_requests === 3 && ua.total_tokens === 36 && ua.keys_used === 3, 'admin sees alice: 3 requests, 36 tokens, 3 keys', JSON.stringify(ua));
  r = await call('/api/usage/detail', { method: 'POST', cookie: ck, body: { id: ua.id } });
  ok(r.j.by_key.length === 3 && r.j.by_model[0].model === M, 'per-key breakdown');
  r = await call('/api/state', { cookie: ckA });
  const body2 = JSON.stringify(r.j);
  ok(r.j.admin === undefined && !body2.includes('rafi@') && !body2.includes('mim@') && !body2.includes('AIza'), 'normal user sees no Gmail/keys of the pool');
  r = await call('/api/state', { cookie: ck });
  ok(!JSON.stringify(r.j).includes('AIzaMOCK') && !JSON.stringify(r.j).includes('"secret"'), 'admin state never contains key secrets');

  console.log('quota handling');
  await mock(mk('B'), M, 'day_quota', 40000);
  const seen = [];
  for (let i = 0; i < 4; i++) { r = await gen(tB); seen.push(r.s === 200 ? r.j._hub.key_tail : r.s); }
  ok(seen.every((x) => x === 'AAAA' || x === 'CCCC' || x === 'BBBB'), 'calls still succeed', seen.join());
  const before = (await hits())[mk('B')];
  for (let i = 0; i < 4; i++) await gen(tB);
  ok((await hits())[mk('B')] === before, 'hub stopped calling the used-up key B');
  r = await call('/api/state', { cookie: ck });
  const rowB = r.j.admin.status[M].find((x) => x.tail === 'BBBB');
  ok(rowB.state === 'cooling' && rowB.until > Date.now() / 1000, 'B parked as used-up with a reset time');
  ok(r.j.admin.status[M].at(-1).tail === 'BBBB', 'used-up key sorted to the bottom');
  const rowB2 = (await call('/api/state', { cookie: ck })).j.admin.status['gemini-flash-latest'].find((x) => x.tail === 'BBBB');
  ok(rowB2.state === 'available', 'same key still ready for another model (per-model quota)');

  console.log('lease mode (admin only)');
  r = await call('/v1/lease', { method: 'POST', token: tA, body: { models: [M] } });
  ok(r.s === 403, 'normal user cannot lease a raw key');
  const l1 = await call('/v1/lease', { method: 'POST', token: tAdmin, body: { models: [M], ttl: 120 } });
  const l2 = await call('/v1/lease', { method: 'POST', token: tAdmin, body: { models: [M], ttl: 120 } });
  ok(l1.s === 200 && l2.s === 200 && l1.j.api_key && l1.j.key_tail !== l2.j.key_tail, 'two leases got two different keys');
  r = await call('/v1/lease', { method: 'POST', token: tAdmin, body: { models: [M] } });
  ok(r.s === 503 && 'next_available_at' in r.j, 'no free key -> 503 with next time', JSON.stringify(r.j));
  r = await gen(tB);
  ok((r.s === 200 && r.j._hub.model !== M) || r.s === 503, 'proxy: keys for the asked model busy -> another model answers (or 503 if none)', JSON.stringify(r.j).slice(0, 160));
  r = await call('/v1/lease/' + l1.j.lease_id + '/release', { method: 'POST', token: tAdmin, body: { outcome: 'ok', requests: 5 } });
  ok(r.s === 200, 'release ok');
  r = await call('/v1/lease/' + l1.j.lease_id + '/release', { method: 'POST', token: tAdmin, body: { outcome: 'ok' } });
  ok(r.s === 404, 'double release refused');
  r = await call('/v1/lease/' + l2.j.lease_id + '/release', { method: 'POST', token: tAdmin, body: { outcome: 'quota_day' } });
  r = await gen(tB);
  ok(r.s === 200 || r.s === 503, 'after release the hub works again');

  console.log('contribute a key');
  r = await call('/api/contribute/add', { method: 'POST', cookie: ckB, body: { gmail: 'bobs@gmail.com', key: mk('F'), label: 'bob key' } });
  ok(r.s === 200, 'bob contributes his own key');
  const kid = r.j.id;
  r = await call('/api/state', { cookie: ckB });
  ok(r.j.my_keys.length === 1 && r.j.my_keys[0].tail === 'FFFF', 'bob sees his key');
  r = await call('/api/contribute/delete', { method: 'POST', cookie: ckA, body: { id: kid } });
  ok(r.s === 404, "alice cannot delete bob's key");
  r = await call('/api/state', { cookie: ck });
  ok(r.j.admin.profiles.some((p) => p.tail === 'FFFF' && p.owner === 'bob'), 'admin sees it in the pool, owner = bob');

  console.log('wallet: own keys first, private by default');
  const bobId = (await call('/api/state', { cookie: ck })).j.admin.users.find((u) => u.username === 'bob').id;
  await call('/api/admin/users.update', { method: 'POST', cookie: ck, body: { id: bobId, daily_limit: 0 } });
  r = await gen(tB);
  ok(r.s === 200 && r.j._hub.source === 'own' && r.j._hub.key_tail === 'FFFF', 'bob (pool limit 0) still works on his own key', JSON.stringify(r.j && r.j._hub || r.j));
  r = await gen(tB);
  ok(r.s === 200 && r.j._hub.source === 'own', 'own-key requests are not limited');
  r = await call('/v1/status', { token: tB });
  ok(r.j.wallet.own_used === 2 && r.j.wallet.pool_left === 0 && r.j.wallet.own_keys === 1, 'wallet: 2 own-key requests, pool left 0, 1 own key', JSON.stringify(r.j.wallet));
  const adminTails = [];
  for (let i = 0; i < 6; i++) { r = await gen(tAdmin, [M, 'gemini-flash-latest']); if (r.s === 200) adminTails.push(r.j._hub.key_tail); }
  ok(adminTails.length && !adminTails.includes('FFFF'), "a private contributed key is never used for others", adminTails.join());
  r = await call('/api/contribute/share', { method: 'POST', cookie: ckB, body: { id: kid, shared: true } });
  ok(r.s === 200, 'bob shares his key with the pool');
  const after = [];
  for (let i = 0; i < 6; i++) { r = await gen(tAdmin, ['gemini-flash-latest']); if (r.s === 200) after.push(r.j._hub.key_tail); }
  ok(after.includes('FFFF'), 'shared key now serves others too', after.join());
  r = await call('/api/state', { cookie: ckA });
  ok(r.j.availability.models.every((m) => !('gmail' in m)) && r.j.wallet && r.j.wallet.pool_limit === 3, 'user state has wallet and anonymous availability');

  console.log('agent-friendly endpoints');
  r = await call('/v1/help');
  ok(r.s === 200 && r.raw.includes('/v1/status') && r.raw.includes('chat/completions'), 'public guide for agents at /v1/help');
  r = await call('/v1/models', { token: tB });
  ok(r.s === 200 && r.j.data.some((m) => m.id === 'auto'), 'OpenAI-style model list');
  r = await call('/v1/chat/completions', { method: 'POST', token: tB, body: { model: 'auto', messages: [{ role: 'system', content: 'be short' }, { role: 'user', content: 'hi' }] } });
  ok(r.s === 200 && /hello from/.test(r.j.choices[0].message.content) && r.j.usage.total_tokens === 12, 'OpenAI-style chat completion', r.raw.slice(0, 200));
  r = await call('/v1/chat/completions', { method: 'POST', token: tB, body: { model: 'auto', stream: true, messages: [{ role: 'user', content: 'hi' }] } });
  ok(r.s === 200 && r.raw.includes('chat.completion.chunk') && r.raw.trim().endsWith('data: [DONE]'), 'OpenAI-style streaming answer');
  r = await call('/v1/chat/completions', { method: 'POST', token: 'hub_wrong', body: { model: 'auto', messages: [{ role: 'user', content: 'hi' }] } });
  ok(r.s === 401 && r.j.error && r.j.error.message, 'OpenAI-style error shape');
  r = await call('/v1beta/models/' + M + ':generateContent', { method: 'POST', headers: { 'x-goog-api-key': tB }, body });
  ok(r.s === 200 && r.j.candidates && !r.j._hub, 'Gemini-style generateContent with x-goog-api-key');
  r = await call('/v1beta/models/' + M + ':streamGenerateContent?alt=sse', { method: 'POST', headers: { 'x-goog-api-key': tB }, body });
  ok(r.s === 200 && r.raw.startsWith('data: {'), 'Gemini-style streaming');
  r = await call('/v1beta/models', { headers: { 'x-goog-api-key': tB } });
  ok(r.s === 200 && r.j.models.some((m) => m.name === 'models/' + M), 'Gemini-style model list');
  r = await call('/api/chat', { method: 'POST', cookie: ckB, body: { model: 'auto', messages: [{ role: 'user', text: 'hi' }] } });
  ok(r.s === 200 && /hello from/.test(r.j.text), 'live chat on the website');

  console.log('voice, embeddings, admin tools');
  r = await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-embedding-001', kind: 'embed' } });
  ok(r.s === 200, 'admin adds an embedding model');
  r = await call('/v1/embeddings', { method: 'POST', token: tB, body: { model: 'auto', input: ['one', 'two'] } });
  ok(r.s === 200 && r.j.data.length === 2 && r.j.data[0].embedding.length === 3, 'OpenAI-style embeddings', r.raw.slice(0, 200));
  r = await call('/v1beta/models/gemini-embedding-001:embedContent', { method: 'POST', headers: { 'x-goog-api-key': tB }, body: { content: { parts: [{ text: 'hi' }] } } });
  ok(r.s === 200 && r.j.embedding && r.j.embedding.values.length === 3, 'Gemini-style embedContent');
  const sp1 = await fetch(HUB + '/v1/audio/speech', { method: 'POST', headers: { authorization: 'Bearer ' + tB, 'content-type': 'application/json' }, body: JSON.stringify({ input: 'আজকের খবর', voice: 'puck' }) });
  const wav = Buffer.from(await sp1.arrayBuffer());
  ok(sp1.status === 200 && sp1.headers.get('content-type') === 'audio/wav' && wav.slice(0, 4).toString() === 'RIFF' && wav.length === 44 + 4800 && sp1.headers.get('x-hub-voice') === 'Puck', 'text to speech returns a WAV file', sp1.status + ' ' + wav.length);
  r = await call('/api/admin/models.discover', { method: 'POST', cookie: ck, body: {} });
  ok(r.s === 200 && r.j.models.some((m) => m.name === 'gemini-embedding-001'), 'admin can fetch the model list from Google');
  r = await call('/api/logs', { cookie: ck });
  ok(r.s === 200 && r.j.rows.length > 5 && r.j.rows[0].username, 'request log for the admin');
  r = await call('/api/logs?errors=1', { cookie: ck });
  ok(r.s === 200 && r.j.rows.every((x) => x.outcome !== 'ok'), 'error-only filter');
  ok((await call('/api/logs', { cookie: ckB })).s === 403, 'request log is admin only');
  ok((await call('/api/cron/daily')).s === 401, 'daily job refuses callers without the cron secret');
  r = await call('/api/cron/daily', { headers: { authorization: 'Bearer test-cron-secret-0123456789' } });
  ok(r.s === 200 && 'revived' in r.j, 'daily job runs with the cron secret');

  console.log('today counts + learned limits');
  {
    const st2 = (await call('/api/state', { cookie: ck })).j;
    const anyRow = Object.values(st2.admin.status).flat()[0];
    ok(anyRow && typeof anyRow.used === 'number' && 'rpd' in anyRow && st2.admin.count_reset_at && typeof st2.admin.profiles[0].today === 'number', 'overview has per key+model today count, limit and reset time');
    ok(st2.admin.models.some((m) => m.rpd === 250), 'daily limit learned from Google\'s 429 (quotaValue)', JSON.stringify(st2.admin.models.map((m) => [m.name, m.rpd])));
  }
  console.log('503 tells agents what to do');
  const held = [];
  for (let i = 0; i < 6; i++) { const l = await call('/v1/lease', { method: 'POST', token: tAdmin, body: { models: [M], ttl: 60 } }); if (l.s === 200) held.push(l.j.lease_id); }
  r = await gen(tAdmin, [M]);
  ok(r.s === 200 && r.j._hub.model !== M, 'every key busy on the asked model: the hub answers with another model by itself', JSON.stringify(r.j).slice(0, 200));
  for (const id of held) await call('/v1/lease/' + id + '/release', { method: 'POST', token: tAdmin, body: { outcome: 'unused' } });

  console.log('Google "high demand" (503) is not the key\'s fault');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  for (const c of letters) await mock(mk(c), 'gemini-flash-latest', 'overloaded');
  r = await gen(tAdmin, ['gemini-flash-latest', M]);
  ok(r.s === 200 && r.j._hub.model === M, 'busy model is skipped, the next asked model answers', JSON.stringify(r.j).slice(0, 200));
  r = await gen(tAdmin, ['gemini-flash-latest']);
  ok(r.s === 200 && r.j._hub.model !== 'gemini-flash-latest', 'only the busy model asked: another model answers, no "high demand" error', JSON.stringify(r.j).slice(0, 200));
  for (const c of letters) await mock(mk(c), 'gemini-flash-latest', 'hang');
  let t1 = Date.now();
  r = await gen(tAdmin, ['gemini-flash-latest', M]);
  const took = Date.now() - t1;
  ok(r.s === 200 && r.j._hub.model === M && took < 6000, `a stuck model is overtaken by the next one (answer in ${took} ms, not 45 s)`, JSON.stringify(r.j).slice(0, 160));
  t1 = Date.now();
  r = await gen(tAdmin, ['gemini-flash-latest', M]);
  ok(r.s === 200 && r.j._hub.model === M && Date.now() - t1 < 1500, 'next request goes straight to the healthy model', String(Date.now() - t1));
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-slow-test', kind: 'text' } });
  for (const c of letters) await mock(mk(c), 'gemini-slow-test', 'hang');
  t1 = Date.now();
  r = await gen(tAdmin, ['gemini-slow-test', M]);
  const hedged = Date.now() - t1;
  ok(r.s === 200 && r.j._hub.model === M && hedged >= 1400 && hedged < 5000, `hedging: a model with no history that hangs is overtaken after ~1.5 s (took ${hedged} ms)`, JSON.stringify(r.j).slice(0, 160));
  await call('/api/admin/models.delete', { method: 'POST', cookie: ck, body: { name: 'gemini-slow-test' } });
  for (const c of letters) await mock(mk(c), 'gemini-flash-latest', 'ok');
  r = await gen(tAdmin, ['gemini-flash-latest']);
  ok(r.s === 200, 'once Google recovers the same keys work at once (no cooldown, no penalty)', JSON.stringify(r.j).slice(0, 200));

  console.log('per-minute limit');
  await call('/api/admin/users.create', { method: 'POST', cookie: ck, body: { username: 'speedy', password: 'password-speedy', daily_limit: 100, rpm_limit: 2 } });
  const ckS = (await call('/api/login', { method: 'POST', body: { username: 'speedy', password: 'password-speedy' } })).setCookie.split(';')[0];
  const tS = (await call('/api/token/create', { method: 'POST', cookie: ckS, body: { name: 'fast', project: 'Fast' } })).j.token;
  const sp = [];
  for (let i = 0; i < 3; i++) sp.push((await gen(tS, ['gemini-flash-latest', M])).s);
  ok(sp[0] === 200 && sp[1] === 200 && sp[2] === 429, 'third request in a minute is refused (rpm 2)', sp.join());
  r = await call('/api/usage/csv?days=7', { cookie: ck });
  ok(r.s === 200 && r.raw.startsWith('day,user,model,key,source,requests,tokens') && r.raw.includes('alice'), 'usage CSV export');
  r = await call('/api/usage/csv', { cookie: ckA });
  ok(r.s === 403, 'CSV is admin only');

  console.log('account safety');
  r = await call('/api/password', { method: 'POST', cookie: ckA, body: { old: 'nope', new: 'new-password-1' } });
  ok(r.s === 403, 'password change needs the old password');
  r = await call('/api/password', { method: 'POST', cookie: ckA, body: { old: 'password-alice', new: 'new-password-1' } });
  ok(r.s === 200, 'password changed');
  const ckA2 = r.setCookie && r.setCookie.split(';')[0];
  r = await call('/api/login', { method: 'POST', body: { username: 'alice', password: 'new-password-1' } });
  ok(r.s === 200, 'new password works');
  ok((await call('/api/state', { cookie: ckA })).s === 401, 'old sessions are signed out after a password change');
  ok(ckA2 && (await call('/api/state', { cookie: ckA2 })).s === 200, 'the browser that changed it stays signed in');
  const uid = (await call('/api/state', { cookie: ck })).j.admin.users.find((u) => u.username === 'bob').id;
  await call('/api/admin/users.update', { method: 'POST', cookie: ck, body: { id: uid, enabled: false } });
  r = await gen(tB);
  ok(r.s === 401, 'disabled user: API key stops working');
  r = await call('/api/state', { cookie: ckB });
  ok(r.s === 401, 'disabled user: session stops working');
  r = await call('/api/admin/users.update', { method: 'POST', cookie: ck, body: { id: 1, enabled: false } });
  ok(r.s === 400, 'admin cannot lock themselves out');
  for (let i = 0; i < 9; i++) r = await call('/api/login', { method: 'POST', body: { username: 'boss', password: 'x' + i }, headers: { 'x-forwarded-for': '9.9.9.9' } });
  ok(r.s === 429, 'repeated wrong passwords are rate-limited');

  console.log('works as a drop-in key in AI apps');
  r = await fetch(HUB + '/v1beta/models/gemini-9-ultra:generateContent?key=' + tAdmin, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: 'hi' }] }] }) });
  ok(r.status === 200, 'Gemini style: key in ?key= and a model name the hub does not run -> answered anyway', String(r.status));
  r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'gpt-4o', messages: [{ role: 'user', content: 'hi' }] } });
  ok(r.s === 200 && r.j.choices && r.j.choices[0].message.content, 'OpenAI style with model "gpt-4o" -> answered by a hub model', JSON.stringify(r.j).slice(0, 160));
  r = await fetch(HUB + '/v1beta/models/gemini-2.5-pro', { headers: { 'x-goog-api-key': tAdmin } });
  ok(r.status === 200, 'model lookup for any name succeeds (apps check before use)');
  r = await fetch(HUB + '/v1beta/models/x:generateContent?key=hub_notarealkey_000000000000', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  ok(r.status === 401, 'a wrong ?key= is refused');
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-3.5-flash-lite', kind: 'text', rpd: 20 } });
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-3.1-flash-lite', kind: 'text', rpd: 500 } });
  r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'auto', messages: [{ role: 'user', content: 'hi' }] } });
  ok(r.s === 200 && r.j.model !== 'gemini-3.5-flash-lite', 'auto prefers models with a roomy daily limit over a 20/day one', r.j.model);
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-3.5-flash-lite', kind: 'text', rpd: 0 } });
  await call('/api/admin/models.save', { method: 'POST', cookie: ck, body: { name: 'gemini-3.1-flash-lite', kind: 'text', rpd: 0 } });
  {
    const big = await fetch(HUB + '/v1/audio/speech', { method: 'POST', headers: { authorization: 'Bearer ' + tAdmin, 'content-type': 'application/json' }, body: JSON.stringify({ input: 'LONG_VOICE chapter', voice: 'Charon' }) });
    const buf = Buffer.from(await big.arrayBuffer());
    ok(big.status === 200 && buf.length === 6_000_044 && buf.subarray(0, 4).toString() === 'RIFF', 'a 6 MB voice file comes through whole (streamed)', big.status + ' ' + buf.length);
    const g = await fetch(HUB + '/v1beta/models/gemini-3.8-flash-tts:generateContent', { method: 'POST', headers: { 'x-goog-api-key': tAdmin, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: 'LONG_VOICE' }] }], generationConfig: { responseModalities: ['AUDIO'] } }) });
    const gj = await g.json();
    ok(g.status === 200 && Buffer.from(gj.candidates[0].content.parts[0].inlineData.data, 'base64').length === 6_000_000, 'Gemini-style voice answer of 8 MB JSON arrives whole');
  }
  console.log('per-key safety rules');
  {
    const mk = async (rules) => (await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'rule-test', project: 'Rule tests', ...rules } })).j.token;
    const chat = (tok, extra = {}, h = {}) => call('/v1/chat/completions', { method: 'POST', token: tok, headers: h, body: { model: 'auto', messages: [{ role: 'user', content: 'hi' }], ...extra } });
    const tDay = await mk({ daily_limit: 2 });
    const d1 = await chat(tDay), d2 = await chat(tDay), d3 = await chat(tDay);
    ok(d1.s === 200 && d2.s === 200 && d3.s === 429 && /daily limit/.test(d3.raw), 'key daily limit stops the 3rd request (even for admin)', d3.s + ' ' + d3.raw.slice(0, 120));
    const tRpm = await mk({ rpm_limit: 1 });
    const r1 = await chat(tRpm), r2 = await chat(tRpm);
    ok(r1.s === 200 && r2.s === 429 && /per minute/.test(r2.raw), 'key per-minute limit', r2.s);
    const tText = await mk({ kinds: ['text'] });
    const sp = await call('/v1/audio/speech', { method: 'POST', token: tText, body: { input: 'hello', voice: 'Kore' } });
    ok((await chat(tText)).s === 200 && sp.s === 403 && /only be used for: text/.test(sp.raw), 'text-only key cannot make voice', sp.s + ' ' + sp.raw.slice(0, 100));
    const tIp = await mk({ allowed_ips: '198.51.100.9' });
    const ipBad = await chat(tIp, {}, { 'x-real-ip': '203.0.113.5' }), ipOk = await chat(tIp, {}, { 'x-real-ip': '198.51.100.9' });
    ok(ipBad.s === 403 && ipOk.s === 200, 'IP-locked key works only from its IP', ipBad.s + '/' + ipOk.s);
    const tGuard = await mk({ guard_ips: 2 });
    const g = [];
    for (const ip of ['10.0.0.1', '10.0.0.2', '10.0.0.1', '10.0.0.3', '10.0.0.1']) g.push((await chat(tGuard, {}, { 'x-real-ip': ip })).s);
    ok(g.join() === '200,200,200,403,403', 'key used from too many addresses pauses itself', g.join());
    const st = await call('/api/state', { cookie: ck });
    const gk = st.j.admin.tokens.find((x) => x.tail === tGuard.slice(-4));
    ok(gk && gk.enabled === false && /leaked/.test(gk.paused_reason || ''), 'auto-pause shows the reason on the page');
    ok(st.j.admin.events.some((e) => e.kind === 'key_auto_paused'), 'auto-pause is written to Activity');
    await call('/api/token/resume', { method: 'POST', cookie: ck, body: { id: gk.id } });
    ok((await chat(tGuard, {}, { 'x-real-ip': '10.0.0.9' })).s === 200, 'owner can resume a paused key');
    await call('/api/token/pause', { method: 'POST', cookie: ck, body: { id: gk.id } });
    const pz = await chat(tGuard);
    ok(pz.s === 403 && /paused/.test(pz.raw), 'paused key is refused', pz.s);
    const rot = await call('/api/token/rotate', { method: 'POST', cookie: ck, body: { id: gk.id } });
    ok(rot.s === 200 && (await chat(tGuard)).s === 401 && (await chat(rot.j.token)).s === 200, 'new secret: old one dead at once, new one works (and is unpaused)');
    const tExp = await mk({});
    const ek = (await call('/api/state', { cookie: ck })).j.admin.tokens.find((x) => x.tail === tExp.slice(-4));
    await call('/api/token/update', { method: 'POST', cookie: ck, body: { id: ek.id, name: 'exp', expires_days: 1 } });
    ok((await chat(tExp)).s === 200, 'key works before it expires');
    const tMo = await mk({ max_output: 50 });
    const mo = await chat(tMo, { max_tokens: 4000 });
    ok(mo.s === 200, 'max-output key answers', mo.s);
    const wrong = [];
    for (let i = 0; i < 31; i++) wrong.push((await call('/v1/models', { token: 'hub_' + 'x'.repeat(30) + i, headers: { 'x-real-ip': '192.0.2.77' } })).s);
    ok(wrong[0] === 401 && wrong[30] === 429, 'many wrong keys from one address get slowed down', wrong[0] + '…' + wrong[30]);
    const bad = await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'x', project: 'Rule tests', allowed_ips: 'not an ip!' } });
    ok(bad.s === 400, 'bad IP text is refused');
  }
  console.log('probe & key management');
  const kA = (await call('/api/state', { cookie: ck })).j.admin.profiles.find((p) => p.tail === 'AAAA').id;
  r = await call('/api/admin/keys.probe', { method: 'POST', cookie: ck, body: { id: kA } });
  ok(r.s === 200 && r.j.results.length >= 3, 'probe one key against all models');
  ok(r.j.results.filter((x) => /tts/.test(x.model)).every((x) => x.outcome === 'skipped_voice'), 'probe spends no voice quota');
  {
    const t2 = Date.now();
    r = await call('/api/admin/keys.probe', { method: 'POST', cookie: ck, body: { id: kA } });
    ok(r.s === 200 && Date.now() - t2 < 3000, 'probe is quick (models checked in parallel)', String(Date.now() - t2));
  }
  r = await call('/api/admin/keys.update', { method: 'POST', cookie: ck, body: { id: kA, enabled: false } });
  const st = (await call('/api/state', { cookie: ck })).j.admin.status[M].find((x) => x.tail === 'AAAA');
  ok(st.state === 'off', 'turned-off key shows as off');
  r = await call('/api/admin/keys.delete', { method: 'POST', cookie: ck, body: { id: kA } });
  ok(r.s === 200, 'key deleted');
  console.log('other providers');
  {
    const oai = (o) => fetch(OAI + '/_control', { method: 'POST', body: JSON.stringify(o) });
    const last = async () => (await fetch(OAI + '/_last')).json();
    let st = (await call('/api/state', { cookie: ck })).j.admin;
    ok(st.providers.some((p) => p.id === 'nvidia') && st.providers.some((p) => p.id === 'ovh' && p.keyless), 'built-in providers are listed');
    ok(!st.models.find((m) => m.name === 'gemini-4-hydrogen').enabled, 'a Gemini model Google does not list is switched off by the model sync');
    r = await call('/v1/models', { token: tAdmin });
    ok(!r.j.data.some((m) => /@/.test(m.id)), 'no other-provider models before a provider is ready');
    // keyless provider: switch it on and use it by name
    await call('/api/admin/providers.toggle', { method: 'POST', cookie: ck, body: { id: 'ovh', enabled: true } });
    r = await call('/v1/models', { token: tAdmin });
    ok(r.j.data.some((m) => m.id === 'deepseek-v4.1-flash@ovh' && m.owned_by === 'ovh'), 'switched-on keyless provider shows its models');
    r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'deepseek-v4.1-flash@ovh', messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'hello' }] } });
    ok(r.s === 200 && r.j.choices[0].message.content === 'mock:DeepSeek-V4.1-Flash-1017:hello sys=S' && r.j.model === 'deepseek-v4.1-flash@ovh', 'OpenAI call served by the keyless provider, reasoning text stripped', JSON.stringify(r.j).slice(0, 200));
    const lr = await last();
    ok(lr.auth === '', 'keyless provider gets no Authorization header');
    r = await call('/v1/models/' + M + ':generateContent', { method: 'POST', headers: { 'x-goog-api-key': tAdmin }, body: { contents: [{ parts: [{ text: 'hi' }] }] } });
    ok(r.s === 200 && r.j.candidates && /hello from/.test(r.j.candidates[0].content.parts[0].text), 'Gemini format also works on /v1/models/... (newer Google SDKs)', JSON.stringify(r.j).slice(0, 160));
    r = await call('/v1/models', { token: tAdmin });
    ok(r.s === 200 && r.j.object === 'list', 'OpenAI model list on /v1/models is unchanged');
    // Gemini-style caller falls back to another provider when every Gemini key is used up
    await mock('*', M, 'day_quota'); await mock('*', 'gemini-3.5-flash-lite', 'day_quota'); await mock('*', 'gemini-flash-latest', 'day_quota');
    r = await call('/v1beta/models/' + M + ':generateContent', { method: 'POST', headers: { 'x-goog-api-key': tAdmin }, body: { contents: [{ role: 'user', parts: [{ text: 'ping' }] }] } });
    ok(r.s === 200 && /@ovh$/.test(r.j.modelVersion) && /^mock:.*:ping$/.test(r.j.candidates[0].content.parts[0].text), 'Gemini-format request answered by another provider when Gemini is used up', JSON.stringify(r.j).slice(0, 220));
    // video can only go to Gemini: no fallback to a text provider
    r = await call('/v1beta/models/' + M + ':generateContent', { method: 'POST', headers: { 'x-goog-api-key': tAdmin }, body: { contents: [{ parts: [{ inlineData: { mimeType: 'video/mp4', data: 'AAAA' } }, { text: 'what happens?' }] }] } });
    ok(r.s !== 200 || !/@/.test(r.j.modelVersion || ''), 'video request is never sent to a text-only provider', String(r.s) + ' ' + JSON.stringify(r.j).slice(0, 300));
    // pictures only go to models that see images
    await oai({ reset: true });
    r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'deepseek-v4.1-flash@ovh,qwen3.5-397b@ovh', messages: [{ role: 'user', content: [{ type: 'text', text: 'what is this' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,iVBORw0KGgo=' } }] }] } });
    const lim = await last();
    ok(r.s === 200 && r.j.model === 'qwen3.5-397b@ovh' && lim.calls.every((c) => c !== 'DeepSeek-V4.1-Flash-1017') && ['Qwen3.5-397B-A17B', 'Qwen3.8-27B'].includes(lim.last.model) && lim.last.messages[0].content.some((p) => p.type === 'image_url'), 'picture goes to an image-capable model as image_url', (lim.last && lim.last.model) + ' ' + JSON.stringify(r.j).slice(0, 300) + ' calls=' + JSON.stringify(lim.calls));
    // a provider that needs a key: wrong key refused, good key accepted, its models appear
    r = await call('/api/admin/keys.add', { method: 'POST', cookie: ck, body: { provider: 'nvidia', key: 'BAD-nvapi-key-123456' } });
    ok(r.s === 400 && /rejected/.test(r.j.error), 'wrong provider key is refused', JSON.stringify(r.j));
    r = await call('/api/admin/keys.add', { method: 'POST', cookie: ck, body: { provider: 'nvidia', key: 'nvapi-good-key-123456', label: 'nv' } });
    ok(r.s === 200, 'good provider key is added', JSON.stringify(r.j));
    await call('/api/admin/keys.add', { method: 'POST', cookie: ck, body: { provider: 'nvidia', key: 'nvapi-good-key-123456' } }).then((x) => ok(x.s === 409, 'same provider key twice refused'));
    await oai({ reset: true });
    r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'best', messages: [{ role: 'user', content: 'hi' }] } });
    ok(r.s === 200 && r.j.model === 'kimi-k3.1-pro@nvidia' && (await last()).auth === 'Bearer nvapi-good-key-123456', '"best" picks the strongest model (Gemini used up)', r.j.model);
    // provider limits: a used-up model rests, the next one answers
    await oai({ model: 'moonshotai/kimi-k3.1-pro', mode: 'day' });
    r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'best', messages: [{ role: 'user', content: 'hi' }] } });
    ok(r.s === 200 && r.j.model !== 'kimi-k3.1-pro@nvidia', 'daily limit on one provider model moves on to the next', r.j.model);
    st = (await call('/api/state', { cookie: ck })).j.admin;
    ok((st.status['kimi-k3.1-pro@nvidia'] || []).some((x) => x.state === 'cooling'), 'used-up provider model shows as cooling');
    ok(!st.profiles.some((p) => p.tail === '3456'), 'provider keys stay out of the Gemini key list');
    // probing a provider key, switching a provider off
    const nvKey = st.providers.find((p) => p.id === 'nvidia').keys[0];
    r = await call('/api/admin/keys.probe', { method: 'POST', cookie: ck, body: { id: nvKey.id } });
    ok(r.s === 200 && r.j.results.length >= 5, 'probe checks every model of the provider');
    await call('/api/admin/providers.toggle', { method: 'POST', cookie: ck, body: { id: 'nvidia', enabled: false } });
    r = await call('/v1/models', { token: tAdmin });
    ok(!r.j.data.some((m) => /@nvidia$/.test(m.id)), 'switched-off provider disappears from the model list');
    // own provider
    r = await call('/api/admin/providers.save', { method: 'POST', cookie: ck, body: { name: 'My Relay', base_url: 'https://relay.example.com/v1', keyless: true, models: 'org/big-model:free | Big Model | image' } });
    ok(r.s === 200 && r.j.id === 'my-relay', 'admin adds an own OpenAI-compatible provider', JSON.stringify(r.j));
    r = await call('/v1/chat/completions', { method: 'POST', token: tAdmin, body: { model: 'big-model@my-relay', messages: [{ role: 'user', content: 'yo' }] } });
    ok(r.s === 200 && /mock:org\/big-model:free:yo/.test(r.j.choices[0].message.content), 'own provider answers', JSON.stringify(r.j).slice(0, 160));
    r = await call('/api/admin/providers.save', { method: 'POST', cookie: ck, body: { name: 'x', base_url: 'http://10.0.0.1/v1', models: 'a' } });
    ok(r.s === 400, 'own provider must use https');
    r = await call('/api/admin/providers.delete', { method: 'POST', cookie: ck, body: { id: 'groq' } });
    ok(r.s === 400, 'built-in provider cannot be deleted');
    await call('/api/admin/providers.delete', { method: 'POST', cookie: ck, body: { id: 'my-relay' } });
    // web chat with the strongest-first choice and an uploaded video (Google resumable upload, pinned key)
    await mock('*', M, 'ok'); await mock('*', 'gemini-3.5-flash-lite', 'ok'); await mock('*', 'gemini-flash-latest', 'ok');
    r = await call('/api/chat', { method: 'POST', cookie: ck, body: { model: 'auto', messages: [{ role: 'user', text: 'hi' }] } });
    ok(r.s === 200 && !/@/.test(r.j.hub.model), '"auto" uses Gemini first when Gemini works', r.j.hub && r.j.hub.model);
    r = await call('/api/chat', { method: 'POST', cookie: ck, body: { model: 'auto', messages: [{ role: 'user', text: 'see', files: [{ url: 'https://www.youtube.com/watch?v=abc' }] }] } });
    ok(r.s === 200 && !/@/.test(r.j.hub.model), 'YouTube link goes to Gemini', r.s + ' ' + JSON.stringify(r.j).slice(0, 120));
    // big video: resumable upload in pieces, then the key that holds the file answers
    const C14 = 262144 * 14;
    r = await call('/api/upload/start', { method: 'POST', cookie: ck, body: { mime: 'video/mp4', size: C14 + 1000, name: 'farm.mp4' } });
    ok(r.s === 200 && r.j.id && r.j.chunk === C14, 'video upload starts', JSON.stringify(r.j));
    const up = r.j.id;
    const raw = (path, buf) => fetch(HUB + path, { method: 'POST', headers: { cookie: ck, origin: HUB, 'content-type': 'application/octet-stream' }, body: buf }).then(async (x) => ({ s: x.status, j: await x.json().catch(() => ({})) }));
    r = await raw(`/api/upload/chunk?id=${up}&offset=5`, Buffer.alloc(10));
    ok(r.s === 409, 'a piece out of order is refused');
    r = await raw(`/api/upload/chunk?id=${up}&offset=0`, Buffer.alloc(C14));
    ok(r.s === 200 && r.j.done === false, 'first piece taken', JSON.stringify(r.j));
    r = await raw(`/api/upload/chunk?id=${up}&offset=${C14}`, Buffer.alloc(1000));
    ok(r.s === 200 && r.j.done === true && r.j.state === 'PROCESSING', 'last piece finishes the upload', JSON.stringify(r.j));
    r = await call('/api/chat', { method: 'POST', cookie: ck, body: { model: 'auto', messages: [{ role: 'user', text: 'what happens', files: [{ upload: up }] }] } });
    ok(r.s === 409, 'chat waits while Google prepares the video', String(r.s));
    r = await call('/api/upload/status?id=' + up, { cookie: ck });
    ok(r.s === 200 && r.j.state === 'ACTIVE', 'upload status turns ACTIVE', JSON.stringify(r.j));
    r = await call('/api/chat', { method: 'POST', cookie: ck, body: { model: 'best', messages: [{ role: 'user', text: 'what happens', files: [{ upload: up }] }] } });
    const lg = await (await fetch(MOCK + '/_lastgen')).json();
    ok(r.s === 200 && !/@/.test(r.j.hub.model) && JSON.stringify(lg.body).includes('mock.files/files/up') && JSON.stringify(lg.body).includes(lg.key + '"'), 'video question goes to Gemini, on the key that holds the file', JSON.stringify(r.j).slice(0, 160) + ' ' + JSON.stringify(lg).slice(0, 200));
    await call('/api/admin/providers.toggle', { method: 'POST', cookie: ck, body: { id: 'ovh', enabled: false } });
  }
  console.log('sections, combined limit, projects');
  {
    await call('/api/admin/providers.toggle', { method: 'POST', cookie: ck, body: { id: 'nvidia', enabled: true } });
    let st = (await call('/api/state', { cookie: ck })).j;
    const cap = st.capacity, gs = cap.sections.find((x) => x.id === 'gemini'), M1 = gs.models.find((m) => m.name === M);
    ok(cap && cap.total.text && cap.total.text.limit > 0, 'dashboard has a combined daily limit for text', JSON.stringify(cap && cap.total.text));
    ok(M1 && M1.limit === M1.rpd * (gs.keys - M1.shared_keys) && M1.limit > 0 && !M1.estimated, 'a limit Google reported is used for every key', JSON.stringify(M1));
    const est = gs.models.filter((m) => m.estimated);
    ok(est.length && est.every((m) => (/flash-lite/.test(m.name) ? m.rpd === 500 : /tts/.test(m.name) ? m.rpd === 10 : /embedding/.test(m.name) ? m.rpd === 1000 : m.rpd === 20)), 'other Gemini models use the free-tier numbers until Google reports theirs', JSON.stringify(est.map((m) => [m.name, m.rpd])));
    const nv = cap.sections.find((x) => x.id === 'nvidia');
    ok(nv && nv.per === 'key' && nv.rpm === 40 && nv.kinds.text.rpm_uncapped === 40 * nv.keys, 'NVIDIA counts per minute (no daily cap)', JSON.stringify(nv && nv.kinds));
    ok(gs.free && /project/.test(gs.free.scale) && gs.signup && cap.sections.find((x) => x.id === 'groq').free.needs, 'each section says what its free plan gives and needs');
    const sumSec = cap.sections.reduce((a, x) => a + ((x.kinds.text || {}).limit || 0), 0);
    ok(sumSec === cap.total.text.limit, 'combined limit = sum of the sections');
    r = await call('/api/admin/providers.limits', { method: 'POST', cookie: ck, body: { id: 'nvidia', per: 'key', rpd: 1000, rpm: 40 } });
    ok(r.s === 200, 'admin can set a section limit');
    st = (await call('/api/state', { cookie: ck })).j;
    ok(st.capacity.total.text.limit === sumSec + 1000 * nv.keys, 'a new daily limit adds to the combined limit', st.capacity.total.text.limit + ' vs ' + (sumSec + 1000 * nv.keys));
    // keys that may only use some sections
    const pr = await call('/api/project/create', { method: 'POST', cookie: ck, body: { name: 'Rahim website', person: 'Rahim', note: 'chat widget' } });
    ok(pr.s === 200 && pr.j.id, 'project created', JSON.stringify(pr.j));
    ok((await call('/api/project/create', { method: 'POST', cookie: ck, body: { name: 'rahim WEBSITE' } })).s === 409, 'two projects cannot share a name');
    const gOnly = (await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'rahim-gemini', project_id: pr.j.id, providers: ['gemini'] } })).j;
    const nOnly = (await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'rahim-nvidia', project_id: pr.j.id, providers: ['nvidia'] } })).j;
    ok(gOnly.token && nOnly.token && gOnly.project_id === pr.j.id, 'keys made for the project with chosen sections');
    ok((await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'x', project_id: pr.j.id, providers: [] } })).s === 400, 'a key needs at least one section');
    ok((await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'x', project_id: pr.j.id, providers: ['nope'] } })).s === 400, 'unknown section refused');
    r = await call('/v1/models', { token: gOnly.token });
    ok(r.s === 200 && r.j.data.filter((m) => !['auto', 'best'].includes(m.id)).every((m) => m.owned_by === 'google'), 'Gemini-only key lists only Gemini models', JSON.stringify(r.j.data.map((m) => m.id)));
    r = await call('/v1/models', { token: nOnly.token });
    ok(r.j.data.filter((m) => !['auto', 'best'].includes(m.id)).every((m) => /@nvidia$/.test(m.id)), 'NVIDIA-only key lists only NVIDIA models');
    await mock('*', M, 'day_quota'); await mock('*', 'gemini-3.5-flash-lite', 'day_quota'); await mock('*', 'gemini-flash-latest', 'day_quota');
    let okCalls = { gemini: 0, nvidia: 0 };
    for (let i = 0; i < 3; i++) {
      r = await call('/v1/chat/completions', { method: 'POST', token: gOnly.token, body: { model: 'auto', messages: [{ role: 'user', content: 'hi' }] } });
      if (r.s === 200) okCalls.gemini++;
      ok(r.s !== 200 || !/@/.test(r.j.model), 'Gemini-only key never falls back to other sections, even when Gemini runs low', r.s + ' ' + (r.j.model || JSON.stringify(r.j).slice(0, 120)));
    }
    r = await call('/v1/chat/completions', { method: 'POST', token: nOnly.token, body: { model: 'gemini-3.1-flash-lite', messages: [{ role: 'user', content: 'hi' }] } });
    ok(r.s === 200 && /@nvidia$/.test(r.j.model), 'NVIDIA-only key is answered inside its section', r.j.model);
    if (r.s === 200) okCalls.nvidia++;
    r = await call('/v1beta/models/' + M + ':generateContent', { method: 'POST', headers: { 'x-goog-api-key': nOnly.token }, body: { contents: [{ parts: [{ inlineData: { mimeType: 'video/mp4', data: 'AAAA' } }, { text: 'what?' }] }] } });
    ok(r.s !== 200, 'video on a key without the Gemini section is refused', String(r.s));
    await mock('*', M, 'ok'); await mock('*', 'gemini-3.5-flash-lite', 'ok'); await mock('*', 'gemini-flash-latest', 'ok');
    for (let i = 0; i < 3; i++) if ((await call('/v1/chat/completions', { method: 'POST', token: gOnly.token, body: { model: M, messages: [{ role: 'user', content: 'hi ' + i }] } })).s === 200) okCalls.gemini++;
    const want = okCalls.gemini + okCalls.nvidia;
    // project numbers
    st = (await call('/api/state', { cookie: ck })).j;
    const P1 = st.projects.find((p) => p.id === pr.j.id);
    ok(P1 && P1.keys === 2 && P1.today === want && P1.person === 'Rahim', 'project shows its keys and today\'s requests', JSON.stringify(P1));
    ok(st.projects.some((p) => p.name === 'Admin tools'), 'every key belongs to a project');
    const D = (await call('/api/project/detail', { method: 'POST', cookie: ck, body: { id: pr.j.id } })).j;
    ok(D.summary.requests === want && D.summary.tokens > 0 && D.by_section.length === 2 && D.by_key.length === 2 && D.by_day.length >= 1, 'project detail: by section, key, day', JSON.stringify(D).slice(0, 300));
    ok(D.by_section.find((x) => x.provider === 'gemini').requests === okCalls.gemini && D.by_section.find((x) => x.provider === 'nvidia').requests === okCalls.nvidia, 'project detail splits requests by section');
    r = await call('/v1/status', { token: gOnly.token });
    ok(r.s === 200 && r.j.models.length && r.j.models.every((m) => m.provider === 'gemini'), '/v1/status for a Gemini-only key shows only Gemini models', JSON.stringify((r.j.models || []).map((m) => m.name)));
    r = await call('/v1/status', { token: nOnly.token });
    ok(r.s === 200 && r.j.models.length && r.j.models.every((m) => m.provider === 'nvidia'), '/v1/status for an NVIDIA-only key shows only NVIDIA models', JSON.stringify((r.j.models || []).map((m) => m.name)));
    r = await call('/v1/embeddings', { method: 'POST', token: nOnly.token, body: { model: 'auto', input: ['one'] } });
    ok(r.s !== 200 && !(r.j && r.j.data), 'embeddings on a key without the Gemini section are refused', r.s + ' ' + r.raw.slice(0, 120));
    r = await call('/v1/embeddings', { method: 'POST', token: gOnly.token, body: { model: 'auto', input: ['one'] } });
    ok(r.s === 200 && r.j.data.length === 1, 'embeddings still work on a Gemini-only key', r.raw.slice(0, 120));
    r = await call('/v1/lease', { method: 'POST', token: nOnly.token, body: { models: [M] } });
    ok(r.s === 403, 'lease mode refused for a key without the Gemini section (no real Google key handed out)', String(r.s));
    ok(st.admin.tokens.every((t) => t.project_id), 'no API key is left without a project', JSON.stringify(st.admin.tokens.filter((t) => !t.project_id).map((t) => t.name)));
    const nTok = st.admin.tokens.find((t) => t.name === 'rahim-nvidia');
    await call('/api/token/update', { method: 'POST', cookie: ck, body: { id: nTok.id, name: 'rahim-nvidia', daily_limit: 500, providers: ['nvidia'] } });
    r = await call('/api/token/update', { method: 'POST', cookie: ck, body: { id: nTok.id, name: 'rahim-nvidia', daily_limit: 9, providers: [] } });
    const nAfter = (await call('/api/state', { cookie: ck })).j.admin.tokens.find((t) => t.id === nTok.id);
    ok(r.s === 400 && nAfter.providers === 'nvidia', 'updating a key to no sections is refused and keeps its sections', r.s + ' ' + nAfter.providers);
    ok(nAfter.daily_limit === 500, 'a refused key update changes nothing', 'daily_limit=' + nAfter.daily_limit);
    // move a key to another project, change its sections
    const tok = st.admin.tokens.find((t) => t.name === 'rahim-nvidia');
    r = await call('/api/token/update', { method: 'POST', cookie: ck, body: { id: tok.id, project: 'Rahim app 2', providers: 'all' } });
    st = (await call('/api/state', { cookie: ck })).j;
    const moved = st.admin.tokens.find((t) => t.id === tok.id);
    ok(r.s === 200 && moved.providers === '' && st.projects.find((p) => p.id === moved.project_id).name === 'Rahim app 2', 'a key can move to another project and get all sections');
    // other users cannot see or touch the admin's projects
    await mkUser('carol', 20);
    const ckC = (await call('/api/login', { method: 'POST', body: { username: 'carol', password: 'password-carol' } })).setCookie.split(';')[0];
    await call('/api/token/create', { method: 'POST', cookie: ckC, body: { name: 'c-bot', project: 'Carol shop' } });
    ok((await call('/api/project/detail', { method: 'POST', cookie: ckC, body: { id: pr.j.id } })).s === 404, "a user cannot read someone else's project");
    ok((await call('/api/project/delete', { method: 'POST', cookie: ckC, body: { id: pr.j.id } })).s === 404, "a user cannot delete someone else's project");
    const stB = (await call('/api/state', { cookie: ckC })).j;
    ok(stB.projects.length === 1 && stB.projects[0].name === 'Carol shop' && !stB.capacity, 'users only see their own projects, no hub-wide limits', JSON.stringify(stB.projects.map((p) => p.name)));
    r = await call('/api/token/create', { method: 'POST', cookie: ckC, body: { name: 'sneak', project_id: pr.j.id } });
    ok(r.s === 404 && !r.j.token, "a user cannot make a key inside someone else's project", JSON.stringify(r.j));
    const cTok = (await call('/api/state', { cookie: ckC })).j.tokens.find((t) => t.name === 'c-bot');
    r = await call('/api/token/update', { method: 'POST', cookie: ckC, body: { id: cTok.id, name: 'c-bot', project_id: pr.j.id } });
    const cAfter = (await call('/api/state', { cookie: ckC })).j.tokens.find((t) => t.id === cTok.id);
    ok(r.s === 404 && cAfter.project_id === cTok.project_id, "a user cannot move their key into someone else's project", r.s + ' ' + cAfter.project_id);
    st = (await call('/api/state', { cookie: ck })).j;
    const carolId = st.admin.users.find((x) => x.username === 'carol').id;
    ok((await call('/api/token/create', { method: 'POST', cookie: ck, body: { name: 'x', user_id: carolId, project_id: pr.j.id } })).s === 404, "even the admin cannot put carol's key in the admin's project");
    ok(st.projects.some((p) => p.name === 'Carol shop' && p.owner === 'carol'), 'admin sees every user\'s projects with their owner');
    ok((await call('/api/project/update', { method: 'POST', cookie: ckC, body: { id: pr.j.id, name: 'mine now' } })).s === 404, "a user cannot rename someone else's project");
    ok((await call('/api/admin/providers.limits', { method: 'POST', cookie: ckC, body: { id: 'nvidia', per: 'key', rpd: 1 } })).s === 403, 'only the admin can change section limits');
    ok((await call('/api/admin/providers.limits', { method: 'POST', cookie: ck, body: { id: 'no-such-section', rpd: 1 } })).s === 404, 'limits for an unknown section -> 404');
    const p2 = (await call('/api/project/create', { method: 'POST', cookie: ck, body: { name: 'Rahim shop' } })).j;
    ok((await call('/api/project/update', { method: 'POST', cookie: ck, body: { id: p2.id, name: 'RAHIM website' } })).s === 409, 'renaming a project to a name already taken -> 409');
    ok((await call('/api/project/update', { method: 'POST', cookie: ck, body: { id: p2.id, name: 'rahim SHOP' } })).s === 200, 'a project can change the case of its own name');
    ok((await call('/api/project/delete', { method: 'POST', cookie: ck, body: { id: p2.id } })).j.keys_removed === 0, 'an empty project deletes cleanly');
    r = await call('/api/project/delete', { method: 'POST', cookie: ck, body: { id: pr.j.id } });
    ok(r.s === 200 && r.j.keys_removed === 1, 'deleting a project removes its keys', JSON.stringify(r.j));
    ok((await call('/v1/models', { token: gOnly.token })).s === 401, 'removed key stops working');
    // hub API keys are refused on /api routes (dashboard needs a session cookie)
    r = await call('/api/token/create', { method: 'POST', token: tAdmin, body: { name: 'x', project: 'y' } });
    ok(r.s === 403, 'hub key cannot create keys via /api/token/create', r.s + ' ' + r.raw);
    r = await call('/api/admin/providers.limits', { method: 'POST', token: tAdmin, body: { id: 'nvidia' } });
    ok(r.s === 403, 'hub key cannot call admin /api routes', r.s + ' ' + r.raw);
    r = await call('/api/project/detail', { method: 'POST', token: tAdmin, body: { id: pr.j.id } });
    ok(r.s === 403, 'hub key cannot read project detail', r.s + ' ' + r.raw);
    r = await call('/api/me', { token: tAdmin });
    ok(r.s === 200, '/api/me still answers for a hub key', r.s + ' ' + r.raw);
  }

} catch (e) { failn++; console.log('CRASH', e); }
finally { procs.forEach((p) => p.kill()); }
console.log(`\n${pass} passed, ${failn} failed`);
process.exit(failn ? 1 : 0);
