import { clearCookie } from '../lib/session.js';

const out = request => new Response(null, { status: 303, headers: { Location: new URL('/login.html?out=1', request.url).toString(), 'set-cookie': clearCookie(), 'cache-control': 'no-store' } });
export const GET = out;
export const POST = out;
