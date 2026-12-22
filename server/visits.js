// Visits that came from one of the agency's own ads: how many opened the form,
// started, finished, called, or left — and on which screen.
//
// Only a visit whose first address carried utm_campaign is counted, and only
// in numbers: one row per visit with a random id for that browser tab, the
// ad's tags, language, product and the names of the screens it reached. No
// name, answer, IP address or browser. The request itself carries the same
// tags in quote_requests.origin_json; the two are never joined.
//
//   POST /api/visit      from assets/sh-track.js, same origin only
//   GET  /api/ad-stats   for the AMS, with the secret the two already share
//                        (x-site-secret = AMS_DOCS_SECRET). Counts only.
//
// docs/ad-campaigns.md has the contract.

import { isBot } from './attribution.js';
import { BIZ } from './biz-schema.js';

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ad_visits (
    id TEXT PRIMARY KEY, day TEXT NOT NULL, first_at TEXT NOT NULL, last_at TEXT NOT NULL,
    campaign TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT '', medium TEXT NOT NULL DEFAULT '',
    lang TEXT NOT NULL DEFAULT 'en', landing TEXT NOT NULL DEFAULT '',
    product TEXT NOT NULL DEFAULT '', step TEXT NOT NULL DEFAULT '', seq INTEGER NOT NULL DEFAULT 0, seen TEXT NOT NULL DEFAULT '|',
    started INTEGER NOT NULL DEFAULT 0, submitted INTEGER NOT NULL DEFAULT 0,
    called INTEGER NOT NULL DEFAULT 0, texted INTEGER NOT NULL DEFAULT 0)`,
  'CREATE INDEX IF NOT EXISTS ad_visits_campaign ON ad_visits (campaign, day)',
];
const ready = new WeakMap();
function ensure(db) {
  if (!ready.has(db)) ready.set(db, db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e) => { ready.delete(db); throw e; }));
  return ready.get(db);
}

// The screens, by the name quote.html gives them, in the order a visitor meets
// them. server/test/visits.test.mjs fails if the form gains one missing here.
export const FLOWS = {
  car: ['type', 'disclosure', 'address', 'current', 'lookup', 'vehicles', 'drivers', 'coverage', 'contact'],
  home: ['type', 'disclosure', 'address', 'property', 'details', 'construction', 'foundation', 'siding', 'flooring', 'countertops',
    'systems', 'roof', 'garage', 'household', 'hhist', 'missing', 'hreview', 'contact'],
  renters: ['type', 'rKind', 'rValue', 'rPets', 'rLandlord', 'rLiab', 'rClaims', 'rInsured', 'rStart', 'address', 'missing', 'contact'],
  moto: ['type', 'disclosure', 'address', 'bikes', 'riders', 'riding', 'incidents', 'history', 'covPolicy', 'covBike', 'covExtras', 'covSummary', 'contact'],
};
const bizPages = BIZ.pages.map((p) => p.id);
const biz = ['type', 'biz:start', 'biz:facts', 'biz:coverages', ...bizPages.filter((x) => x !== 'start' && x !== 'facts').map((x) => 'biz:' + x), 'biz:missing', 'biz:review', 'contact'];
FLOWS.business = biz;
FLOWS.commercial = biz;
const LABELS = {
  type: 'Choose a product', disclosure: 'Permission to look up information', address: 'Address', current: 'Current insurance', lookup: 'Vehicle lookup',
  vehicles: 'Vehicles', drivers: 'Drivers', coverage: 'Coverage', contact: 'Name, phone and send', property: 'The property', details: 'Home details',
  construction: 'Construction', foundation: 'Foundation', siding: 'Siding', flooring: 'Flooring', countertops: 'Countertops', systems: 'Home systems',
  roof: 'Roof', garage: 'Garage', household: 'Household', hhist: 'Insurance history', missing: 'Missing answers', hreview: 'Review',
  rKind: 'Kind of home', rValue: 'Value of belongings', rPets: 'Pets', rLandlord: 'Landlord', rLiab: 'Liability', rClaims: 'Claims',
  rInsured: 'Current insurance', rStart: 'Start date', bikes: 'Motorcycles', riders: 'Riders', riding: 'Riding history', incidents: 'Incidents',
  history: 'Insurance history', covPolicy: 'Coverage: policy', covBike: 'Coverage: motorcycle', covExtras: 'Coverage: extras', covSummary: 'Coverage summary',
  'biz:coverages': 'Business: coverages', 'biz:missing': 'Business: missing answers', 'biz:review': 'Business: review', request: 'Short request form',
};
for (const p of BIZ.pages) LABELS['biz:' + p.id] = 'Business: ' + p.h;
export const labelOf = (s) => (s === '' ? 'Did not open the form' : LABELS[s] || s);
const ORDER = [...new Set(['type', ...FLOWS.car.slice(0, -1), ...FLOWS.home.slice(0, -3), ...FLOWS.renters.slice(0, -2), ...FLOWS.moto.slice(0, -1), 'missing', 'hreview',
  ...biz.slice(0, -1), 'request', 'contact'])];
const PRODUCTS = ['car', 'home', 'renters', 'moto', 'business', 'commercial', 'mexico', 'mobilehome'];

// A campaign's code as the AMS makes it: lowercase letters, digits, - and _.
export const code = (s) => String(s || '').toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 60);

const TYPES = ['view', 'step', 'start', 'submit', 'call', 'text'];
export async function visit(request, env, now = Date.now()) {
  try {
    const site = request.headers.get('Sec-Fetch-Site');
    if (site && site !== 'same-origin') return json(403, { ok: false });
    const raw = await request.text();
    if (raw.length > 1200) return json(413, { ok: false });
    let b; try { b = JSON.parse(raw); } catch (e) { return json(400, { ok: false }); }
    const campaign = code(b && b.campaign), n = Number(b && b.n);
    if (!campaign || !/^[0-9a-f]{32}$/.test(String(b.v)) || !TYPES.includes(b.type) || !Number.isInteger(n) || n < 1 || n > 200) return json(400, { ok: false });
    if (!env.DB || isBot(request)) return json(202, { ok: true });
    const step = b.type === 'step' && LABELS[b.step] ? b.step : '';
    const product = PRODUCTS.includes(b.product) ? b.product : '';
    const landing = /^\/[a-z0-9/._-]*$/i.test(String(b.landing || '')) ? String(b.landing).slice(0, 120) : '';
    const at = new Date(now).toISOString();
    const is = (t) => (b.type === t ? 1 : 0);
    await ensure(env.DB);
    // One statement, so messages that arrive together or out of order add up:
    // the last screen is the one with the highest number, not the last to land.
    await env.DB.prepare(`INSERT INTO ad_visits (id, day, first_at, last_at, campaign, content, source, medium, lang, landing, product, step, seq, seen, started, submitted, called, texted)
      VALUES (?1, ?2, ?3, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)
      ON CONFLICT(id) DO UPDATE SET last_at = MAX(last_at, excluded.last_at),
        product = CASE WHEN excluded.product <> '' AND (excluded.seq > seq OR product = '') AND submitted = 0 THEN excluded.product ELSE product END,
        step = CASE WHEN excluded.step <> '' AND (excluded.seq > seq OR step = '') THEN excluded.step ELSE step END,
        seq = CASE WHEN excluded.step <> '' THEN MAX(seq, excluded.seq) ELSE seq END,
        seen = CASE WHEN excluded.step <> '' AND instr(seen, excluded.seen) = 0 THEN seen || substr(excluded.seen, 2) ELSE seen END,
        started = MAX(started, excluded.started), submitted = MAX(submitted, excluded.submitted),
        called = MAX(called, excluded.called), texted = MAX(texted, excluded.texted)`)
      .bind(b.v, elPasoDay(now), at, campaign, code(b.content), code(b.source), code(b.medium), b.lang === 'es' ? 'es' : 'en', landing, product, step,
        step ? n : 0, step ? '|' + step + '|' : '|', is('start') || is('submit'), is('submit'), is('call'), is('text')).run();
    return json(202, { ok: true });
  } catch (e) {
    console.warn('[visits] not counted', e && e.message);
    return json(202, { ok: true });
  }
}
// The agency's day, not London's.
const elPasoDay = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Denver' });

async function sameSecret(a, b) {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const IDLE = 30 * 60e3;      // no word for half an hour: they left
const KEEP = 400 * 864e5;    // a little over a year, then the rows go

export async function adStats(request, env, now = Date.now()) {
  const given = request.headers.get('x-site-secret') || '';
  if (!env.AMS_DOCS_SECRET) return json(503, { error: 'not_configured' });
  if (!given || !(await sameSecret(given, env.AMS_DOCS_SECRET))) return json(401, { error: 'secret' });
  if (!env.DB) return json(503, { error: 'database' });
  const q = new URL(request.url).searchParams;
  const to = DAY.test(q.get('to') || '') ? q.get('to') : elPasoDay(now);
  const from = DAY.test(q.get('from') || '') ? q.get('from') : elPasoDay(now - 29 * 864e5);
  const only = code(q.get('campaign'));
  const db = env.DB;
  await ensure(db);
  await db.prepare('DELETE FROM ad_visits WHERE first_at < ?').bind(new Date(now - KEEP).toISOString()).run();
  const cut = new Date(now - IDLE).toISOString();
  const N = `COUNT(*) visits, SUM(seen <> '|') opened, SUM(started) started, SUM(submitted) submitted, SUM(called) called, SUM(texted) texted,
    SUM(submitted = 0 AND last_at >= ?1) active, SUM(submitted = 0 AND last_at < ?1) "left"`;
  const where = 'WHERE day BETWEEN ?2 AND ?3' + (only ? ' AND campaign = ?4' : '');
  const args = only ? [cut, from, to, only] : [cut, from, to];
  const all = async (sql) => (await db.prepare(sql).bind(...args).all()).results || [];
  const head = { v: 1, from, to, updatedAt: new Date(now).toISOString() };
  if (!only) return json(200, { ...head, campaigns: await all(`SELECT campaign, ${N} FROM ad_visits ${where} GROUP BY campaign ORDER BY visits DESC LIMIT 500`) });

  // One campaign: its versions, each with the screens its visits reached and left on.
  const [totals] = await all(`SELECT ${N} FROM ad_visits ${where}`);
  const versions = await all(`SELECT content, lang, source, ${N} FROM ad_visits ${where} GROUP BY content, lang, source ORDER BY visits DESC LIMIT 100`);
  const days = await all(`SELECT day, ${N} FROM ad_visits ${where} GROUP BY day ORDER BY day`);
  const products = await all(`SELECT product, ${N} FROM ad_visits ${where} AND product <> '' GROUP BY product ORDER BY visits DESC`);
  const paths = await all(`SELECT content, product, seen, step, SUM(submitted = 0 AND last_at < ?1) gone, COUNT(*) n FROM ad_visits ${where} GROUP BY content, product, seen, step`);
  const screens = (rows, order) => {
    const m = new Map();
    const at = (s) => { if (!m.has(s)) m.set(s, { step: s, label: labelOf(s), reached: 0, left: 0 }); return m.get(s); };
    for (const r of rows) {
      for (const s of r.seen.split('|').filter(Boolean)) at(s).reached += r.n;
      if (!r.step) at('').reached += r.n;
      if (r.gone) at(r.step).left += r.gone;
    }
    const pos = (s) => (s === '' ? -1 : order.indexOf(s) < 0 ? 999 : order.indexOf(s));
    return [...m.values()].sort((a, b) => pos(a.step) - pos(b.step));
  };
  const zero = { visits: 0, opened: 0, started: 0, submitted: 0, called: 0, texted: 0, active: 0, left: 0 };
  return json(200, { ...head, campaign: only, totals: totals && totals.visits ? totals : zero, versions, days,
    screens: screens(paths, ORDER),
    screensByVersion: Object.fromEntries([...new Set(paths.map((p) => p.content))].map((c) => [c, screens(paths.filter((p) => p.content === c), ORDER)])),
    products: products.map((p) => ({ ...p, screens: screens(paths.filter((x) => x.product === p.product), FLOWS[p.product] || ORDER) })) });
}
