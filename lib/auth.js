import { q } from './db.js';
import { sha256, readSession, signSession, verifyPassword, hashPassword } from './crypto.js';
import { HubError, bootstrap } from './pool.js';

const isHttps = (req) => (req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', '')) === 'https';
// On https the cookie uses the __Host- prefix: browsers then refuse it unless Secure, host-only and Path=/ (no subdomain tricks).
const cookieName = (req) => (isHttps(req) ? '__Host-hub' : 'hub_session');

export function cookieOf(req, name) {
  const c = req.headers.get('cookie') || '';
  for (const part of c.split(/;\s*/)) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1); }
  return null;
}
// Vercel sets x-real-ip / x-forwarded-for itself; a client cannot choose them there.
export function clientIp(req) { return (req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0]).trim() || 'local'; }

// Who is calling? A hub API key (scripts) or the signed session cookie (the web page).
export async function authenticate(req) {
  await bootstrap();
  // scripts send "Authorization: Bearer hub_..." (OpenAI style) or "x-goog-api-key: hub_..." (Gemini SDK style)
  const h = req.headers.get('authorization') || '';
  // Gemini-style tools may also put the key in the URL (?key=...), exactly like Google's own API
  const qk = (() => { try { return new URL(req.url).searchParams.get('key') || ''; } catch { return ''; } })();
  const g = (req.headers.get('x-goog-api-key') || (qk.startsWith('hub_') ? qk : '')).trim();
  if (h.startsWith('Bearer ') || g.startsWith('hub_')) {
    const tok = h.startsWith('Bearer ') ? h.slice(7).trim() : g;
    const ip = clientIp(req);
    // guessing keys is pointless (32 random bytes), but a caller that keeps sending wrong keys is slowed down anyway
    const bad = async () => { await q('INSERT INTO login_attempts(ip) VALUES($1)', ['key:' + ip]); return new HubError(401, 'invalid or disabled API key'); };
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM login_attempts WHERE ip=$1 AND ts > now() - interval '10 minutes'`, ['key:' + ip]);
    if (n >= 30) throw new HubError(429, 'too many wrong API keys from this address — wait 10 minutes');
    if (!/^hub_[A-Za-z0-9_-]{20,80}$/.test(tok)) throw await bad();
    const [r] = await q(`SELECT u.*, t.id AS token_id, t.enabled AS t_enabled, t.paused_reason, t.expires_at, t.allowed_ips, t.guard_ips, t.name AS token_name
                         FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = $1`, [sha256(tok)]);
    if (!r || !r.enabled) throw await bad();
    if (!r.t_enabled) throw new HubError(403, 'this API key is paused' + (r.paused_reason ? ': ' + r.paused_reason : '') + ' — the owner can resume it on the Connect page');
    if (r.expires_at && new Date(r.expires_at) < new Date()) throw new HubError(403, 'this API key has expired — create a new one on the Connect page');
    const ips = String(r.allowed_ips || '').split(/[\s,]+/).filter(Boolean);
    if (ips.length && !ips.includes(ip)) throw new HubError(403, `this API key only works from its allowed IP addresses (this request came from ${ip})`);
    // leak guard: count the different addresses a key is used from today; past the owner's threshold the key pauses itself
    const [{ spread }] = await q(`WITH up AS (INSERT INTO token_ips(token_id, day, ip) VALUES($1, (now() AT TIME ZONE 'Asia/Dhaka')::date, $2)
        ON CONFLICT (token_id, day, ip) DO UPDATE SET n = token_ips.n + 1 RETURNING 1)
      SELECT count(*)::int + (SELECT CASE WHEN EXISTS (SELECT 1 FROM token_ips WHERE token_id=$1 AND day=(now() AT TIME ZONE 'Asia/Dhaka')::date AND ip=$2) THEN 0 ELSE 1 END) AS spread
      FROM token_ips WHERE token_id=$1 AND day=(now() AT TIME ZONE 'Asia/Dhaka')::date`, [r.token_id, ip]);
    if (r.guard_ips > 0 && spread > r.guard_ips) {
      const why = `used from ${spread} different internet addresses today (limit ${r.guard_ips}) — it may have leaked`;
      await q('UPDATE tokens SET enabled=false, paused_reason=$2 WHERE id=$1', [r.token_id, why]);
      await q('INSERT INTO events(kind, detail) VALUES($1,$2)', ['key_auto_paused', `${r.username} · ${r.token_name}: ${why}`]);
      throw new HubError(403, 'this API key was paused automatically: ' + why);
    }
    q('UPDATE tokens SET last_used_at = now(), last_ip = $2 WHERE id=$1', [r.token_id, ip]).catch(() => {});
    return { user: r, tokenId: r.token_id, via: 'token' };
  }
  const s = readSession(cookieOf(req, cookieName(req)));
  if (s) {
    const [u] = await q('SELECT * FROM users WHERE id=$1', [s.uid]);
    if (u && u.enabled && (u.session_ver || 0) === (s.v || 0)) return { user: u, tokenId: null, via: 'cookie' };
  }
  throw new HubError(401, 'please sign in');
}

// Browser writes must come from this site itself. Browsers always send Origin (or Sec-Fetch-Site) on fetch POSTs,
// so a cookie-carrying POST without either is refused too. Scripts use API keys, not cookies.
export function checkOrigin(req) {
  if (req.method === 'GET') return;
  const o = req.headers.get('origin');
  const site = req.headers.get('sec-fetch-site');
  if (o) {
    let same = false; try { same = new URL(o).host === req.headers.get('host'); } catch {}
    if (!same) throw new HubError(403, 'cross-site request refused');
  } else if (site && site !== 'same-origin' && site !== 'none') throw new HubError(403, 'cross-site request refused');
  else if (!site && (req.headers.get('cookie') || '').includes('hub')) throw new HubError(403, 'cross-site request refused');
  // raw file pieces for the video upload are the one exception (octet-stream also forces a CORS preflight)
  const ct = req.headers.get('content-type') || '';
  const piece = ct.startsWith('application/octet-stream') && new URL(req.url).pathname === '/api/upload/chunk';
  if (!ct.includes('application/json') && !piece) throw new HubError(415, 'JSON only');
}

const DUMMY = hashPassword('timing-equaliser-not-a-real-password');
export async function login(req, username, password) {
  await bootstrap();
  const ip = clientIp(req), name = String(username || '').trim().toLowerCase().slice(0, 64);
  await q(`DELETE FROM login_attempts WHERE ts < now() - interval '1 day'`);
  // two brakes: 8 failures per IP in 10 min, and 10 failures per username in 15 min (stops slow attacks from many IPs)
  const [{ ipn, un }] = await q(`SELECT count(*) FILTER (WHERE ip=$1 AND ts > now() - interval '10 minutes')::int AS ipn,
                                       count(*) FILTER (WHERE ip=$2 AND ts > now() - interval '15 minutes')::int AS un FROM login_attempts`, [ip, 'user:' + name]);
  if (ipn >= 8 || un >= 10) throw new HubError(429, 'too many failed sign-ins — wait 15 minutes');
  const [u] = await q('SELECT * FROM users WHERE username_norm=$1', [name]);
  // always run the slow hash, so the answer time does not reveal whether the username exists
  const good = verifyPassword(String(password || ''), u ? u.pass_hash : DUMMY);
  if (!(u && u.enabled && good)) {
    await q('INSERT INTO login_attempts(ip) VALUES($1), ($2)', [ip, 'user:' + name]);
    throw new HubError(401, 'wrong username or password');
  }
  await q('DELETE FROM login_attempts WHERE ip=$1', ['user:' + name]);
  return { user: u, cookie: sessionCookie(req, u) };
}
export function sessionCookie(req, u) {
  const token = signSession({ uid: u.id, v: u.session_ver || 0, exp: Math.floor(Date.now() / 1000) + 7 * 86400 });
  return `${cookieName(req)}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${7 * 86400}${isHttps(req) ? '; Secure' : ''}`;
}
export const logoutCookie = (req) => `${cookieName(req)}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${isHttps(req) ? '; Secure' : ''}`;
