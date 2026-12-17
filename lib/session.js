// Signed admin session cookie. The signing key comes from ADMIN_USER and ADMIN_PASSWORD,
// so changing the password in Vercel signs everyone out.
const enc = new TextEncoder();
export const COOKIE = 'ol_admin';
export const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

async function hmac(text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(`ol-admin|${process.env.ADMIN_USER}|${process.env.ADMIN_PASSWORD}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Buffer.from(await crypto.subtle.sign('HMAC', key, enc.encode(text))).toString('base64url');
}

export function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export const configured = () => Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASSWORD);

export async function makeCookie() {
  const exp = Date.now() + MAX_AGE * 1000;
  const value = `${exp}.${await hmac(String(exp))}`;
  return `${COOKIE}=${value}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
}

export const clearCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export async function isLoggedIn(request) {
  if (!configured()) return false;
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = m[1].split('.');
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return same(await hmac(exp), sig);
}
