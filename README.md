# Northline Promotions

Prototype supplier website for a US lanyard manufacturer selling to promotional products distributors.

- `index.html`: the site, with a live lanyard configurator, quantity pricing, best sellers and company sections.
- `admin.html`: admin dashboard to edit the company name, colors, texts, prices, materials, widths, attachments, volume discounts, color swatches, best sellers and contact details.
- `config.json`: all the site's settings. The site reads it on load.

## Editing the site

1. Open `admin.html` and change what you need. Edits are saved in your browser as a draft, and `index.html` shows that draft to you only.
2. Click **Download config.json** (or **Copy settings**).
3. Replace `config.json` in this repository with the new file and commit. The live site updates.

The site must be served over HTTP (GitHub Pages or any web server); opening `index.html` straight from disk can't load `config.json`.

The admin has no login yet: anyone who opens `admin.html` can only change their own draft, not the live site. A shared admin with login and instant saving needs a backend such as Supabase.

Company name, ASI number, contact details and prices are placeholders.
