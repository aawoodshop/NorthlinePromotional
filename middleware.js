import { next } from '@vercel/functions';

// Protects the admin page with a username and password (HTTP Basic Auth).
// Set ADMIN_USER and ADMIN_PASSWORD in Vercel: Project > Settings > Environment Variables.
export const config = { matcher: ['/admin.html', '/admin', '/admin/:path*', '/inbox.html', '/inbox', '/api/:path*'] };

function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default function middleware(request) {
  const user = process.env.ADMIN_USER;
  const pass = process.env.ADMIN_PASSWORD;
  if (!user || !pass) {
    return new Response('Admin login is not set up yet. Add ADMIN_USER and ADMIN_PASSWORD in Vercel > Settings > Environment Variables, then redeploy.', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    let decoded = '';
    try { decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8'); } catch {}
    const i = decoded.indexOf(':');
    if (i > -1 && same(decoded.slice(0, i), user) && same(decoded.slice(i + 1), pass)) return next();
  }
  return new Response('Login required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="OrlandoLanyards admin", charset="UTF-8"', 'cache-control': 'no-store' },
  });
}
