import { next } from '@vercel/functions';
import { configured, isLoggedIn } from './lib/session.js';

// Pages and APIs that need the admin login. login.html and /api/login stay public.
export const config = { matcher: ['/admin.html', '/admin', '/inbox.html', '/inbox', '/api/inbox', '/api/config'] };

export default async function middleware(request) {
  const url = new URL(request.url);
  const api = url.pathname.startsWith('/api/');
  if (!configured()) {
    return new Response('Admin login is not set up yet. Add ADMIN_USER and ADMIN_PASSWORD in Vercel > Settings > Environment Variables, then redeploy.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (await isLoggedIn(request)) return next();
  if (api) return new Response(JSON.stringify({ error: 'login required' }), { status: 401, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  const to = new URL('/login.html', url);
  to.searchParams.set('next', url.pathname);
  return new Response(null, { status: 302, headers: { Location: to.toString(), 'cache-control': 'no-store' } });
}
