// A company's public registration, by its USDOT number, for the commercial
// vehicle questions on /quote.
//
//   GET /api/usdot?n=<digits>   → { found: true, company: {...} } or { found: false }
//
// The source is the FMCSA Company Census File, published by the U.S.
// Department of Transportation on data.transportation.gov (dataset az4n-8mr2):
// open data, no key, updated daily. The page shows what came back and asks
// "is this your company?" before anything is filled in, and never writes over
// something the visitor typed.
//
// Only the number leaves this site. The answer carries what the form can use
// and nothing else: the record's phone, email and officers are left out. When
// the service is slow or refuses, the page says it could not look it up and
// the visitor carries on by hand.
//
// Env (optional): DOT_APP_TOKEN, a free Socrata application token, only if
// the shared limit for anonymous requests is ever reached.

const DATASET = 'https://data.transportation.gov/resource/az4n-8mr2.json';
const FIELDS = ['dot_number', 'legal_name', 'dba_name', 'status_code', 'phy_street', 'phy_city', 'phy_state', 'phy_zip',
  'power_units', 'total_drivers', 'docket1prefix', 'docket1'];
const DAY = 86400;

const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});
function sameSite(request) {
  const s = request.headers.get('Sec-Fetch-Site');
  return !s || s === 'same-origin';
}
const text = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>`\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const count = (v) => (/^\d{1,6}$/.test(String(v || '')) ? String(Number(v)) : '');

export function company(r) {
  return {
    usdot: text(r.dot_number, 8),
    legalName: text(r.legal_name, 120),
    dba: text(r.dba_name, 120),
    active: r.status_code === 'A',
    street: text(r.phy_street, 120), city: text(r.phy_city, 60), state: text(r.phy_state, 2), zip: text(r.phy_zip, 5).replace(/\D/g, ''),
    trucks: count(r.power_units), drivers: count(r.total_drivers),
    mc: r.docket1prefix === 'MC' ? text(r.docket1, 8).replace(/\D/g, '') : '',
  };
}

export async function usdot(request, env, fetchImpl = fetch) {
  if (request.method !== 'GET') return json(405, { error: 'method' });
  if (!sameSite(request)) return json(403, { error: 'origin' });
  const n = String(new URL(request.url).searchParams.get('n') || '').trim();
  if (!/^\d{1,8}$/.test(n) || !Number(n)) return json(400, { error: 'input' });
  const url = DATASET + '?$select=' + FIELDS.join(',') + '&$limit=1&dot_number=' + Number(n);
  let r;
  try {
    r = await fetchImpl(url, {
      headers: { Accept: 'application/json', ...(env && env.DOT_APP_TOKEN ? { 'X-App-Token': env.DOT_APP_TOKEN } : {}) },
      signal: AbortSignal.timeout(7000),
      cf: { cacheTtl: DAY, cacheEverything: true },
    });
  } catch (e) { return json(502, { error: 'source' }); }
  if (!r.ok) { console.warn('[usdot]', r.status); return json(502, { error: 'source' }); }
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return json(502, { error: 'source' });
  const row = rows[0];
  if (!row || String(row.dot_number) !== String(Number(n)) || !row.legal_name) return json(200, { found: false });
  return json(200, { found: true, company: company(row) });
}
