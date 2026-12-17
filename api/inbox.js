// Inbox API for the owner. Protected by middleware.js (admin username and password).
// Reads and writes the chat tables with the Supabase secret key, which stays on the server.
const SUPABASE_URL = 'https://fwekdarwlqhgwfxiohyi.supabase.co/rest/v1';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

async function db(path, init = {}) {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw Object.assign(new Error('SUPABASE_SECRET_KEY is not set in Vercel'), { status: 503 });
  const r = await fetch(`${SUPABASE_URL}/${path}`, {
    ...init,
    headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init.headers || {}) },
  });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) throw Object.assign(new Error(data?.message || 'Database error'), { status: 502 });
  return data;
}

const uuid = s => /^[0-9a-f-]{36}$/i.test(s || '');

export async function GET(request) {
  try {
    const u = new URL(request.url);
    const conv = u.searchParams.get('conv');
    if (conv) {
      if (!uuid(conv)) return json({ error: 'bad id' }, 400);
      const after = Math.max(0, parseInt(u.searchParams.get('after') || '0', 10) || 0);
      const messages = await db(`chat_messages?select=id,sender,body,created_at&conversation_id=eq.${conv}&id=gt.${after}&order=id.asc`);
      return json({ messages });
    }
    const status = u.searchParams.get('status') === 'closed' ? 'closed' : 'open';
    const conversations = await db(`chat_conversations?select=id,visitor_name,visitor_email,visitor_phone,context,status,unread_by_agent,created_at,last_message_at&status=eq.${status}&order=last_message_at.desc&limit=200`);
    return json({ conversations });
  } catch (e) { return json({ error: e.message }, e.status || 500) }
}

export async function POST(request) {
  try {
    const b = await request.json().catch(() => ({}));
    if (!uuid(b.conv)) return json({ error: 'bad id' }, 400);
    const now = new Date().toISOString();
    if (b.action === 'reply') {
      const body = String(b.body || '').trim().slice(0, 2000);
      if (!body) return json({ error: 'empty' }, 400);
      const [m] = await db('chat_messages', { method: 'POST', body: JSON.stringify({ conversation_id: b.conv, sender: 'agent', body }) });
      await db(`chat_conversations?id=eq.${b.conv}`, { method: 'PATCH', body: JSON.stringify({ last_message_at: now, unread_by_agent: 0, status: 'open' }) });
      return json({ message: m });
    }
    if (b.action === 'read') {
      await db(`chat_conversations?id=eq.${b.conv}`, { method: 'PATCH', body: JSON.stringify({ unread_by_agent: 0 }) });
      return json({ ok: true });
    }
    if (b.action === 'close' || b.action === 'reopen') {
      await db(`chat_conversations?id=eq.${b.conv}`, { method: 'PATCH', body: JSON.stringify({ status: b.action === 'close' ? 'closed' : 'open' }) });
      return json({ ok: true });
    }
    return json({ error: 'unknown action' }, 400);
  } catch (e) { return json({ error: e.message }, e.status || 500) }
}
