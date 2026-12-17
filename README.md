# OrlandoLanyards

Prototype supplier website for a US lanyard manufacturer selling to promotional products distributors.

- `index.html`: the site, with a live lanyard configurator, quantity pricing, best sellers and company sections.
- `admin.html`: admin dashboard to edit the company name, colors, texts, prices, materials, widths, attachments, volume discounts, color swatches, best sellers and contact details.
- `config.json`: all the site's settings. The site reads it on load.

## Editing the site

1. Open `admin.html` and change what you need. Edits are saved in your browser as a draft, and `index.html` shows that draft to you only.
2. Click **Download config.json** (or **Copy settings**).
3. Replace `config.json` in this repository with the new file and commit. The live site updates.

The site must be served over HTTP (GitHub Pages or any web server); opening `index.html` straight from disk can't load `config.json`.

## Admin login

On Vercel, `middleware.js` asks for a username and password before showing `admin.html`. Set them in Vercel under **Project > Settings > Environment Variables**:

- `ADMIN_USER`: the admin username
- `ADMIN_PASSWORD`: the admin password

Then redeploy (Deployments > ... > Redeploy). Until both are set, the admin page shows a "not set up" message. Saving changes straight to the live site (without replacing config.json on GitHub) still needs a backend such as Supabase.

Company name, ASI number, contact details and prices are placeholders.

## Live chat

- `chat.js`: the chat bubble on the site. Visitors write their name, email and message; the conversation is stored in Supabase with the lanyard they were configuring.
- `inbox.html` + `api/inbox.js`: your inbox, protected by the admin login. Reply to visitors in real time, close and reopen conversations, and turn on desktop alerts.
- `supabase/chat.sql`: the tables and functions (already run on the Supabase project).

Vercel needs one more environment variable for the inbox: `SUPABASE_SECRET_KEY` (Supabase > Project Settings > API Keys > Secret keys).
