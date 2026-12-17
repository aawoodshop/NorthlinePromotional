// Saves the site settings from the admin. Protected by middleware.js (admin login).
const SUPABASE_URL = 'https://fwekdarwlqhgwfxiohyi.supabase.co/rest/v1';
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function POST(request) {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return json({ error: 'SUPABASE_SECRET_KEY is not set in Vercel' }, 503);
  const text = await request.text();
  if (text.length > 300000) return json({ error: 'Settings are too large' }, 413);
  let data;
  try { data = JSON.parse(text) } catch { return json({ error: 'Not valid JSON' }, 400) }
  const ok = data && typeof data === 'object' && data.brand && data.pricing && Array.isArray(data.pricing.materials) && data.pricing.materials.length
    && Array.isArray(data.pricing.widths) && data.pricing.widths.length && Array.isArray(data.pricing.hardware) && data.pricing.hardware.length
    && Array.isArray(data.colors?.strap) && data.colors.strap.length && Array.isArray(data.colors?.imprint) && data.colors.imprint.length;
  if (!ok) return json({ error: 'Settings need at least one material, width, attachment, strap color and imprint color' }, 400);
  const updated_at = new Date().toISOString();
  const r = await fetch(`${SUPABASE_URL}/site_config?on_conflict=id`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ id: 'orlandolanyards', data, updated_at }),
  });
  if (!r.ok) return json({ error: 'Could not save: ' + (await r.text()).slice(0, 200) }, 502);
  return json({ ok: true, updated_at });
}
