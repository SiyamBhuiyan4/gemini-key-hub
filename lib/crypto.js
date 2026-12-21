import crypto from 'node:crypto';

function secret(name) {
  const v = process.env[name];
  if (!v || v.length < 16) throw new Error(`${name} must be set (at least 16 characters)`);
  return v;
}
const encKey = () => crypto.createHash('sha256').update('enc:' + secret('KEY_ENC_SECRET')).digest();

export function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', encKey(), iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), ct.toString('base64')].join('.');
}
export function decrypt(blob) {
  const [v, iv, tag, ct] = blob.split('.');
  if (v !== 'v1') throw new Error('bad blob');
  const d = crypto.createDecipheriv('aes-256-gcm', encKey(), Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
}
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return 'scrypt$' + salt.toString('base64') + '$' + h.toString('base64');
}
export function verifyPassword(pw, stored) {
  try {
    const [, s, h] = stored.split('$');
    const got = crypto.scryptSync(pw, Buffer.from(s, 'base64'), 64, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(got, Buffer.from(h, 'base64'));
  } catch { return false; }
}
export function newToken() { return 'hub_' + crypto.randomBytes(24).toString('base64url'); }

// signed session cookie: base64url(payload).hmac
export function signSession(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', secret('SESSION_SECRET')).update(body).digest('base64url');
  return body + '.' + mac;
}
export function readSession(cookie) {
  if (!cookie) return null;
  const [body, mac] = cookie.split('.');
  if (!body || !mac) return null;
  const want = crypto.createHmac('sha256', secret('SESSION_SECRET')).update(body).digest('base64url');
  const a = Buffer.from(mac), b = Buffer.from(want);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() / 1000 ? p : null;
  } catch { return null; }
}
