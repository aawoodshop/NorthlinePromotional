# OrlandoLanyards

Prototype supplier website for a US lanyard manufacturer selling to promotional products distributors.

- `index.html`: the site, with a live lanyard configurator, quantity pricing, best sellers and company sections.
- `admin.html`: admin dashboard to edit the company name, colors, texts, prices, materials, widths, attachments, volume discounts, color swatches, best sellers and contact details.
- `config.json`: fallback copy of the settings (the live settings are in Supabase).
- `login.html`, `api/login.js`, `api/logout.js`, `lib/session.js`: the admin sign-in.
- `api/config.js`: saves the admin's settings to Supabase.

## Editing the site

1. Go to `/login.html` (or **Admin login** in the site footer) and sign in.
2. Change what you need in the admin and click **Save changes**. The site updates right away.

Settings are stored in Supabase (`site_config` table). `config.json` is only a fallback if Supabase can't be reached.

## Admin login

`login.html` signs you in with `ADMIN_USER` and `ADMIN_PASSWORD` (Vercel > Settings > Environment Variables) and keeps you signed in for 7 days with a secure cookie. `middleware.js` sends anyone without that cookie from `admin.html` and `inbox.html` to the login page. Changing the password signs everyone out.

## Live chat

- `chat.js`: the chat bubble on the site. Visitors write their name, email and message; the conversation is stored in Supabase with the lanyard they were configuring.
- `inbox.html` + `api/inbox.js`: your inbox, protected by the admin login. Reply to visitors in real time, close and reopen conversations, and turn on desktop alerts.
- `supabase/chat.sql`: the tables and functions (already run on the Supabase project).

Vercel needs one more environment variable for the inbox: `SUPABASE_SECRET_KEY` (Supabase > Project Settings > API Keys > Secret keys).
