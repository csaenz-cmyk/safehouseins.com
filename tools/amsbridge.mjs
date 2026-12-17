#!/usr/bin/env node
/*
The site and the AMS, joined in one process, with nothing real behind either.

  node tools/amsbridge.mjs /path/to/safehouse-ams

Runs the site's own submit (server/quote-request.js) for all thirteen lines —
the quote form's five and the request form's eight — and hands its AMS call to
the AMS's own handler (functions/web-quote.js in the checkout given), whose
Supabase is a table in memory that ignores a duplicate id the way the real one
is asked to. Fictitious people only; no network, no mail, no database.

It answers the three questions before the eight lines are switched on:
does every request reach the Callback Queue, exactly once, and is the quote
form's row the same with and without the change.
*/
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fakeD1 } from '../server/test/fakes.mjs';
import { submit } from '../server/quote-request.js';
import { QUOTE_LINES, REQUEST_LINES } from '../server/lines.js';

const amsDir = process.argv[2];
if (!amsDir) { console.error('usage: node tools/amsbridge.mjs /path/to/safehouse-ams'); process.exit(2); }
const ams = await import(pathToFileURL(path.resolve(amsDir, 'functions/web-quote.js')).href);

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) failed++; };
const HOST = 'https://staging-x.safehouse-site.pages.dev';
const AMS = 'https://ams.example.test';
const SECRET = 'bridge-secret';

function world(siteOver = {}) {
  const callbacks = new Map(), activity = [], amsAnswers = [], mail = [];
  let writes = 0;
  const supabase = async (url, init) => {
    const u = String(url);
    if (u.endsWith('/rest/v1/callbacks')) {
      const row = JSON.parse(init.body); writes++;
      if (!callbacks.has(row.id)) callbacks.set(row.id, row.data);      // resolution=ignore-duplicates
      return new Response('', { status: 201 });
    }
    if (u.endsWith('/rest/v1/activity_log')) { activity.push(JSON.parse(init.body)); return new Response('', { status: 201 }); }
    return new Response('', { status: 404 });
  };
  const amsEnv = { WEB_DOCS_SECRET: SECRET, SUPABASE_URL: 'https://db.example.test', SUPABASE_SERVICE_KEY: 'k' };
  const net = async (url, init) => {
    if (String(url).startsWith(AMS)) {
      const r = await ams.handle(new Request(url, init), amsEnv, supabase);
      amsAnswers.push(r.status); return r;
    }
    mail.push(String(url)); return new Response('{"id":"x"}');
  };
  const env = { DB: fakeD1(), MAIL_FROM: 'Safe House <s@example.test>', RESEND_API_KEY: 'k',
    AMS_DOCS_URL: AMS + '/web-docs', AMS_DOCS_SECRET: SECRET, ...siteOver };
  return { env, net, callbacks, activity, amsAnswers, mail, writes: () => writes };
}

let n = 0;
const consents = () => ({ notice: { text: 'By selecting…', version: '2026-11-12' },
  sms: { accepted: true, text: 'I agree to receive texts…' },
  marketing: { accepted: false, text: 'I agree to receive promotional…', version: '2026-11-12' } });
const origin = { page: '/es/business-insurance/general-liability/', landing: '/es/texas/', referrer: 'www.google.com',
  channel: 'organic', utm_source: 'gbp', utm_medium: 'organic', utm_campaign: 'perfil' };
function body(line, lang = 'en') {
  n++;
  const contact = { firstName: 'Prueba', lastName: 'Ficticia' + n, phone: '(915) 555-01' + String(n).padStart(2, '0'), email: 'prueba' + n + '@example.com' };
  const base = { idemKey: 'b-' + String(n).padStart(4, '0') + '-abcdefghijklmnop', line, lang, website: '', contact, consents: consents(), origin };
  if (REQUEST_LINES.includes(line)) {
    return { ...base, form: { firstName: contact.firstName, lastName: contact.lastName, source: 'request-form', preferredLanguage: lang,
      request: { businessName: 'Negocio Ficticio ' + n, zip: '79925', state: 'TX', needBy: 'This week' }, notes: 'Prueba.' } };
  }
  return { ...base, form: { firstName: contact.firstName, lastName: contact.lastName, street: '100 Example Street', city: 'El Paso', zip: '79938',
    preferredLanguage: lang,
    ...(line === 'home' ? { property: { yearBuilt: 1990 } } : {}), ...(line === 'moto' ? { motorcycle: { year: 2020, make: 'Honda' } } : {}),
    vehicles: [{ vin: '1HGCM82633A004352', year: 2019, make: 'Honda', model: 'Civic' }],
    drivers: [{ firstName: contact.firstName, lastName: contact.lastName, dob: '1990-05-12', licenseNumber: 'A1234567' }] } };
}
const post = (w, b) => submit(new Request(HOST + '/api/quote-request', {
  method: 'POST', headers: { Origin: HOST, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.' + (n % 200) },
  body: JSON.stringify(b),
}), w.env, w.net).then(async (r) => ({ status: r.status, body: await r.json() }));

// ---- 1. switch off (today): the quote form's five arrive, the eight are not sent
{
  const w = world();
  for (const line of [...QUOTE_LINES, ...REQUEST_LINES]) {
    const r = await post(w, body(line));
    if (r.status !== 200) check(false, 'switch off: ' + line + ' accepted by the site (' + r.status + ' ' + JSON.stringify(r.body) + ')');
  }
  check(w.callbacks.size === QUOTE_LINES.length, 'switch off: the quote form\'s five lines reach the Callback Queue (' + w.callbacks.size + ')');
  check(w.amsAnswers.every((s) => s === 200) && w.amsAnswers.length === QUOTE_LINES.length, 'switch off: the eight request lines are not sent to the AMS at all');
  const saved = w.env.DB.raw.prepare('SELECT COUNT(*) AS c FROM quote_requests').get().c;
  check(saved === 13 && w.mail.length >= 13, 'switch off: all thirteen are still saved and announced on the site');
}

// ---- 2. switch on: all thirteen arrive, once, with everything asked for
{
  const w = world({ AMS_REQUEST_LINES: '1' });
  const ids = {};
  for (const line of [...QUOTE_LINES, ...REQUEST_LINES]) {
    const b = body(line, line === 'gl' ? 'es' : 'en');
    const r1 = await post(w, b);
    const r2 = await post(w, b);                          // the same press again
    check(r1.status === 200 && r2.status === 200 && r1.body.id === r2.body.id, line + ': accepted; a second press is the same request');
    ids[line] = r1.body.id;
  }
  check(w.callbacks.size === 13, 'switch on: thirteen rows in the Callback Queue, one per request (' + w.callbacks.size + ')');
  check(w.amsAnswers.every((s) => s === 200), 'switch on: the AMS answered 200 to every one');
  for (const line of REQUEST_LINES) {
    const c = w.callbacks.get('CB-WEB-' + ids[line]);
    if (!c) { check(false, line + ': row missing'); continue; }
    const d = c.details || {};
    check(c.status === 'pending' && c.source === 'website' && /Prueba Ficticia/.test(c.client) && /^\+1915555/.test(c.phone) && /@example\.com$/.test(c.email)
      && c.reason.startsWith('quote · ') && !!d['Line'] && d['Language'] === (line === 'gl' ? 'Spanish' : 'English')
      && d['Source page'] === origin.page && d['Channel'] === 'organic' && d['UTM source'] === 'gbp' && d['UTM campaign'] === 'perfil'
      && c.webRequest.line === line && !!c.webRequest.at && !c.webSeed && JSON.stringify(d).includes('Negocio Ficticio'),
      line + ': client, contact, product, answers, language, date, source page, UTM and status "pending" — and no rater seed');
  }
  // straight to the AMS a second time, as a retry after a timeout would
  const before = w.callbacks.size;
  const again = await ams.handle(new Request(AMS + '/web-quote', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-site-secret': SECRET },
    body: JSON.stringify({ id: ids.trucking, line: 'trucking', lang: 'en', contact: { firstName: 'Otra', lastName: 'Persona' }, form: { request: {} }, consents: {} }) }),
    { WEB_DOCS_SECRET: SECRET, SUPABASE_URL: 'https://db.example.test', SUPABASE_SERVICE_KEY: 'k' },
    async (u, i) => { if (String(u).endsWith('/callbacks')) { const row = JSON.parse(i.body); if (!w.callbacks.has(row.id)) w.callbacks.set(row.id, row.data); } return new Response('', { status: 201 }); });
  check(again.status === 200 && w.callbacks.size === before && /Prueba Ficticia/.test(w.callbacks.get('CB-WEB-' + ids.trucking).client),
    'a retry of the same request number adds no row and does not overwrite the first');
  const bad = await ams.handle(new Request(AMS + '/web-quote', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-site-secret': 'wrong' }, body: '{}' }),
    { WEB_DOCS_SECRET: SECRET, SUPABASE_URL: 'x', SUPABASE_SERVICE_KEY: 'k' }, async () => new Response(''));
  check(bad.status === 403, 'without the shared secret the AMS refuses');

  // ---- 3. the quote form's own row: the same with the switch on or off
  const car = w.callbacks.get('CB-WEB-' + ids.car);
  check(!!car.webSeed && car.webSeed.vehicles.length === 1 && car.webSeed.drivers.length === 1 && car.reason === 'quote · auto' && car.status === 'pending',
    'car: still carries the Start Quote seed, one driver and one vehicle');
  const w0 = world();
  const fixed = { ...body('car'), idemKey: 'b-fixed-abcdefghijklmnop' };
  const w1 = world({ AMS_REQUEST_LINES: '1' });
  const a = await post(w0, fixed), b2 = await post(w1, fixed);
  const strip = (c) => { const x = JSON.parse(JSON.stringify(c)); delete x.id; delete x.time; delete x.date; delete x.events; delete x.webRequest; delete x.webSmsConsent;
    delete x.details['Website request']; return JSON.stringify(x); };
  check(strip(w0.callbacks.get('CB-WEB-' + a.body.id)) === strip(w1.callbacks.get('CB-WEB-' + b2.body.id)),
    'car: the row is identical with the switch on and off');
}

// ---- 4. the business questionnaire on /quote (tools/bizquote_data.py)
// 'commercial' alone goes to the AMS as the quote form's commercial line always
// has; 'business' waits for the same switch as the request lines.
function bizBody(line, cov) {
  const b = body('commercial');
  b.line = line;
  b.form = { firstName: b.contact.firstName, lastName: b.contact.lastName, businessName: 'Negocio Ficticio LLC', state: 'TX', zip: '79925',
    source: 'safehouseins.com/quote', preferredLanguage: 'en', bizVersion: '2026-12-17', coverageCodes: cov,
    coveragesRequested: cov.map((c) => ({ gl: 'General liability', wc: "Workers' compensation", auto: 'Commercial vehicles' }[c])),
    business: { legalName: 'Negocio Ficticio LLC', entity: 'LLC', yearStarted: '2015' }, size: { payroll: '310000' },
    ...(cov.includes('auto') ? { commercialVehicles: [{ year: '2020', make: 'Ford', model: 'F-150' }], commercialDrivers: [{ firstName: 'Prueba', lastName: 'Ficticia' }] } : {}),
    ...(cov.includes('wc') ? { wcClasses: [{ job: 'Technician', count: '5', payroll: '260000', where: 'TX' }] } : {}) };
  return b;
}
for (const on of [false, true]) {
  const w = world(on ? { AMS_REQUEST_LINES: '1' } : {});
  const rc = await post(w, bizBody('commercial', ['auto']));
  const rb = await post(w, bizBody('business', ['gl', 'wc']));
  const tag = on ? 'switch on' : 'switch off';
  check(rc.status === 200 && rb.status === 200, tag + ': both questionnaire requests are saved on the site');
  const c = w.callbacks.get('CB-WEB-' + rc.body.id);
  check(!!c && c.reason === 'quote · commercial' && !c.webSeed && /Ford/.test(JSON.stringify(c.details)) && /payroll: 310000/.test(c.details.size || ''),
    tag + ': commercial vehicles alone reach the AMS, its vehicles and answers readable' + (c ? '' : ' (row missing)'));
  const bz = w.callbacks.get('CB-WEB-' + rb.body.id);
  if (!on) check(!bz, 'switch off: business is not sent to the AMS');
  else check(!!bz && bz.reason === 'quote · business insurance' && /Technician/.test(JSON.stringify(bz.details)),
    'switch on: business reaches the AMS as "business insurance", with its sections and lists' + (bz ? '' : ' (row missing: the AMS does not know the line yet)'));
  if (on && bz) check(!!bz.details['Coverages requested'], 'switch on: the row names the coverages asked for');
}

console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed');
process.exit(failed ? 1 : 0);
