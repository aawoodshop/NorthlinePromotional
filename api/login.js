import { configured, makeCookie, same } from '../lib/session.js';

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } });

export async function POST(request) {
  if (!configured()) return json({ error: 'Admin login is not set up yet.' }, 503);
  const b = await request.json().catch(() => ({}));
  const okUser = same(String(b.username || '').trim(), process.env.ADMIN_USER);
  const okPass = same(String(b.password || ''), process.env.ADMIN_PASSWORD);
  if (!(okUser && okPass)) {
    await new Promise(r => setTimeout(r, 700)); // slow down guessing
    return json({ error: 'Wrong username or password.' }, 401);
  }
  return json({ ok: true }, 200, { 'set-cookie': await makeCookie() });
}
