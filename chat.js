// OrlandoLanyards live chat widget. Talks to Supabase through three functions
// (chat_start, chat_send, chat_fetch) that only work with this visitor's own token.
(() => {
  const API = 'https://fwekdarwlqhgwfxiohyi.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_soXph-XTPnEWvDRrRj4Q4w_y5DTnIPo';
  const STORE = 'ol-chat';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) || null } catch { return null } };
  const keep = v => { try { v ? localStorage.setItem(STORE, JSON.stringify(v)) : localStorage.removeItem(STORE) } catch {} };
  let conv = load(), last = 0, open = false, timer = null, seen = 0, msgs = [];

  async function rpc(fn, body) {
    const r = await fetch(API + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => null);
    if (!r.ok) throw new Error(data?.message || 'Request failed');
    return data;
  }

  const css = `
  #olc-btn{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:max(18px,env(safe-area-inset-bottom,0px));z-index:60;width:60px;height:60px;border-radius:50%;border:0;background:var(--p,#1240e0);color:#fff;cursor:pointer;box-shadow:0 8px 24px #0b10204d;display:grid;place-items:center}
  #olc-btn:hover{filter:brightness(1.1)}
  #olc-btn b{position:absolute;top:-2px;right:-2px;min-width:22px;height:22px;border-radius:11px;background:var(--red,#e4002b);color:#fff;font:700 12px Inter,sans-serif;display:grid;place-items:center;padding:0 6px}
  #olc{position:fixed;right:max(18px,env(safe-area-inset-right,0px));bottom:calc(max(18px,env(safe-area-inset-bottom,0px)) + 72px);z-index:60;width:min(370px,calc(100vw - 24px));height:min(540px,calc(100dvh - 110px));background:var(--card,#fff);color:var(--ink,#0b0b0f);border:1px solid var(--line,#dfe2ea);border-radius:16px;box-shadow:0 18px 50px #0b102040;display:flex;flex-direction:column;overflow:hidden;font:15px/1.45 Inter,system-ui,sans-serif}
  #olc[hidden]{display:none}
  #olc header{background:var(--night,#0b1020);color:#fff;padding:14px 16px;display:flex;gap:10px;align-items:center}
  #olc header div{flex:1;min-width:0}
  #olc header strong{display:block;font:700 16px "Space Grotesk",Inter,sans-serif}
  #olc header small{color:#c9cfe4;font-size:13px}
  #olc header .dot{width:9px;height:9px;border-radius:50%;background:#35d07f;display:inline-block;margin-right:6px}
  #olc header button{background:none;border:0;color:#fff;font-size:22px;cursor:pointer;width:36px;height:36px;border-radius:8px}
  #olc .body{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;background:var(--zone,#f1f4ff)}
  #olc .m{max-width:82%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}
  #olc .v{align-self:flex-end;background:var(--p,#1240e0);color:#fff;border-bottom-right-radius:4px}
  #olc .a{align-self:flex-start;background:var(--card,#fff);border:1px solid var(--line,#dfe2ea);border-bottom-left-radius:4px}
  #olc .t{font-size:11px;opacity:.7;margin-top:3px}
  #olc .note{font-size:13px;color:var(--mut,#555b6e);text-align:center;margin:4px 0}
  #olc form{display:grid;gap:8px;padding:12px;border-top:1px solid var(--line,#dfe2ea);background:var(--card,#fff)}
  #olc input,#olc textarea{font:16px Inter,sans-serif;width:100%;padding:9px 11px;border:1px solid var(--line,#dfe2ea);border-radius:8px;background:var(--bg,#fff);color:var(--ink,#0b0b0f);box-sizing:border-box}
  #olc textarea{resize:none;height:64px}
  #olc .row{display:flex;gap:8px;align-items:end}
  #olc .row textarea{height:44px}
  #olc .send{font:600 15px Inter,sans-serif;min-height:44px;padding:0 16px;border:0;border-radius:8px;background:var(--p,#1240e0);color:#fff;cursor:pointer;white-space:nowrap}
  #olc .err{color:#c8102e;font-size:13px;margin:0}
  #olc .end{background:none;border:0;color:var(--mut,#555b6e);font-size:13px;text-decoration:underline;cursor:pointer;justify-self:start;padding:0}
  @media(prefers-reduced-motion:no-preference){#olc{animation:olcIn .18s ease-out}@keyframes olcIn{from{opacity:0;transform:translateY(8px)}}}`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const name = () => document.querySelector('.bn')?.textContent || 'OrlandoLanyards';
  document.body.insertAdjacentHTML('beforeend', `
  <button id="olc-btn" type="button" aria-label="Open chat"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg></button>
  <section id="olc" hidden aria-label="Chat with us">
    <header><div><strong id="olc-name"></strong><small><span class="dot"></span>We usually reply within a few hours</small></div><button type="button" id="olc-x" aria-label="Close chat">×</button></header>
    <div class="body" id="olc-body"></div>
    <div id="olc-foot"></div>
  </section>`);
  const $ = id => document.getElementById(id);
  const btn = $('olc-btn'), box = $('olc'), body = $('olc-body'), foot = $('olc-foot');

  function badge(n) { btn.querySelector('b')?.remove(); if (n > 0) btn.insertAdjacentHTML('beforeend', `<b>${n}</b>`) }
  const time = d => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  function drawThread() {
    body.innerHTML = `<p class="note">Questions about lanyards, prices or proofs? Send us a message.</p>` +
      msgs.map(m => `<div class="m ${m.sender === 'visitor' ? 'v' : 'a'}">${esc(m.body)}<div class="t">${m.sender === 'agent' ? esc(name()) + ' · ' : ''}${time(m.created_at)}</div></div>`).join('') +
      (msgs.length && msgs.every(m => m.sender === 'visitor') ? `<p class="note">Thanks! We'll reply here, and by email if you've left the page.</p>` : '');
    body.scrollTop = body.scrollHeight;
  }

  function drawStart(err) {
    body.innerHTML = `<p class="note">Hi! Ask us anything about custom lanyards, prices, proofs or delivery. We'll reply here or by email.</p>`;
    foot.innerHTML = `<form id="olc-f1"><input id="olc-n" required maxlength="80" placeholder="Your name" autocomplete="name"><input id="olc-e" type="email" required maxlength="160" placeholder="Email" autocomplete="email"><input id="olc-p" type="tel" required minlength="7" maxlength="30" pattern="[0-9+()\-. ]{7,30}" placeholder="Phone number" autocomplete="tel" inputmode="tel" title="Phone number, digits only (you can use + ( ) - spaces)"><textarea id="olc-m" required maxlength="2000" placeholder="Your message"></textarea>${err ? `<p class="err">${esc(err)}</p>` : ''}<button class="send" type="submit">Start chat</button></form>`;
    $('olc-f1').onsubmit = async e => {
      e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Sending…';
      try {
        const ctx = (typeof window.olChatContext === 'function' ? window.olChatContext() : {}) || {};
        ctx.page = location.href;
        const r = await rpc('chat_start', { p_name: $('olc-n').value, p_email: $('olc-e').value, p_body: $('olc-m').value, p_context: ctx, p_phone: $('olc-p').value.trim() });
        conv = { id: r[0].conversation_id, token: r[0].token }; keep(conv); last = 0; msgs = []; drawReply(); await poll();
      } catch (er) { drawStart(/phone/.test(er.message) ? 'Please enter a valid phone number.' : 'Could not send. Please try again.') }
    };
  }

  function drawReply(err) {
    foot.innerHTML = `<form id="olc-f2"><div class="row"><textarea id="olc-r" required maxlength="2000" placeholder="Type a message" aria-label="Message"></textarea><button class="send" type="submit">Send</button></div>${err ? `<p class="err">${esc(err)}</p>` : ''}<button class="end" type="button" id="olc-new">Start a new conversation</button></form>`;
    const ta = $('olc-r');
    ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('olc-f2').requestSubmit() } };
    $('olc-f2').onsubmit = async e => {
      e.preventDefault(); const text = ta.value.trim(); if (!text) return; ta.value = '';
      try { await rpc('chat_send', { p_conversation: conv.id, p_token: conv.token, p_body: text }); await poll() }
      catch (er) { ta.value = text; drawReply(/too many/.test(er.message) ? 'Please wait a moment before sending more.' : 'Could not send. Please try again.') }
    };
    $('olc-new').onclick = () => { conv = null; keep(null); msgs = []; last = 0; drawStart() };
  }

  async function poll() {
    if (!conv) return;
    try {
      const rows = await rpc('chat_fetch', { p_conversation: conv.id, p_token: conv.token, p_after: last });
      if (rows.length) { msgs.push(...rows); last = rows[rows.length - 1].id }
      if (open) { seen = msgs.length; drawThread(); badge(0) }
      else badge(msgs.slice(seen).filter(m => m.sender === 'agent').length);
    } catch (er) { if (/not allowed/.test(er.message)) { conv = null; keep(null) } }
  }

  function schedule() { clearInterval(timer); timer = setInterval(poll, open ? 4000 : 20000) }
  function toggle(v) {
    open = v; box.hidden = !v; btn.setAttribute('aria-label', v ? 'Close chat' : 'Open chat'); $('olc-name').textContent = name();
    if (v) { if (conv) { drawThread(); drawReply(); poll() } else drawStart(); setTimeout(() => box.querySelector('input,textarea')?.focus(), 50) }
    schedule();
  }
  btn.onclick = () => toggle(!open);
  $('olc-x').onclick = () => toggle(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) toggle(false) });
  if (conv) { poll().then(() => { seen = msgs.length; badge(0) }); schedule() }
})();
