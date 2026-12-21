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
    if (!/^hub_[A-Za-z0-9_-]{20,80}$/.test(tok)) throw new HubError(401, 'invalid or disabled API key');
    const [r] = await q(`SELECT t.id AS token_id, u.* FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = $1`, [sha256(tok)]);
    if (!r || !r.enabled) throw new HubError(401, 'invalid or disabled API key');
    q('UPDATE tokens SET last_used_at = now() WHERE id=$1', [r.token_id]).catch(() => {});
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
  if (!(req.headers.get('content-type') || '').includes('application/json')) throw new HubError(415, 'JSON only');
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
