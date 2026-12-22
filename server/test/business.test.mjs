// node --test server/test/
// The business questionnaire on /quote (tools/bizquote_data.py): line
// 'business' for any business coverage, 'commercial' for commercial vehicles
// alone. Saved and announced like any request; the notice names the coverages
// and nothing about the business; the agent page lays the answers out by
// screen; the AMS copy waits for AMS_REQUEST_LINES=1 for 'business'.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './fakes.mjs';
import { submit, check } from '../quote-request.js';
import { amsQuoteOn } from '../quote-ams.js';
import { agent } from '../agent.js';
import { customerEmail } from '../customer-email.js';

const ORIGIN = 'https://staging-x.safehouse-site.pages.dev';
let n = 0;
function form(over = {}) {
  return {
    firstName: 'Ana', lastName: 'Ruiz', phone: '(915) 555-0142', email: 'ana@example.com',
    businessName: 'Ruiz HVAC LLC', street: '100 Main St', city: 'El Paso', state: 'TX', zip: '79925',
    source: 'safehouseins.com/quote', preferredLanguage: 'en', notes: '', submittedAt: '2026-12-17T18:00:00Z',
    smsConsent: false, smsConsentAt: null, smsConsentSource: 'safehouseins.com/quote', smsConsentText: null,
    bizVersion: '2026-12-17', coverageCodes: ['gl', 'wc'], coveragesRequested: ['General liability', "Workers' compensation"],
    business: { industry: 'Contractor or trades', state: 'TX', legalName: 'Ruiz HVAC LLC', entity: 'LLC', yearStarted: '2015' },
    operations: { description: 'Residential heating and air conditioning installation and repair.' },
    size: { revenueLast: '850000', employeesFull: '6', payroll: '310000' },
    wc: { wcTx: 'We have workers’ comp now', wcOwners: 'Exclude the owners' },
    owners: [{ name: 'Ana Ruiz', title: 'Owner', ownership: '100' }],
    wcClasses: [{ job: 'HVAC technician', count: '5', payroll: '260000', where: 'TX' }],
    ...over,
  };
}
function body(line, f = form(), over = {}) {
  n++;
  return {
    idemKey: 'b-' + String(n).padStart(4, '0') + '-abcdefghijklmnop', line, lang: 'en', website: '',
    contact: { firstName: 'Ana', lastName: 'Ruiz', phone: '(915) 555-0142', email: 'ana@example.com' },
    form: f,
    consents: { notice: { text: 'By selecting…', version: '2026-11-12' }, sms: { accepted: false, text: '' },
      marketing: { accepted: false, text: 'I agree…', version: '2026-11-12' } },
    ...over,
  };
}
const env = (over = {}) => ({ DB: fakeD1(), MAIL_FROM: 'Safe House <solicitudes@avisos.safehouseins.com>', CF_EMAIL_TOKEN: 't', CF_ACCOUNT_ID: 'acc', ...over });
function mailer() {
  const sent = [];
  const f = async (url, init) => { sent.push({ url, body: init && init.body }); return new Response('{"success":true}'); };
  f.sent = sent;
  return f;
}
const post = (e, b, f) => submit(new Request(ORIGIN + '/api/quote-request', {
  method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.30' },
  body: JSON.stringify(b),
}), e, f).then(async (r) => ({ status: r.status, body: await r.json() }));

test('a business request is saved and announced; the notice names coverages, never the business', async () => {
  const e = env(), f = mailer();
  const r = await post(e, body('business'), f);
  assert.equal(r.status, 200);
  const mail = JSON.parse(f.sent[0].body);
  assert.match(mail.subject, /Business insurance/);
  assert.match(mail.text, /Coverages: General liability, Workers' compensation/);
  for (const secret of ['Ruiz HVAC', '850000', '310000', '100 Main', '79925', 'HVAC technician', '555-0142', 'ana@example.com'])
    assert.ok(!mail.text.includes(secret) && !mail.html.includes(secret), 'notice leaks ' + secret);
});

test('the coverage codes must be known, and answers no deeper than a section or a list', () => {
  const ok = (f, line = 'business') => check(body(line, f));
  const bad = (f, line = 'business') => assert.throws(() => check(body(line, f)));
  ok(form());
  bad(form({ coverageCodes: [] }));
  bad(form({ coverageCodes: ['gl', 'life'] }));
  bad(form({ coverageCodes: 'gl' }));
  bad(form({ coveragesRequested: 'gl' }));
  bad(form({ business: { legalName: { deep: 'x' } } }));
  bad(form({ owners: [{ name: ['x'] }] }));
  bad(form({ owners: Array.from({ length: 31 }, () => ({ name: 'x' })) }));
  // A business line without the questionnaire's coverage list.
  const f = form(); delete f.coverageCodes; delete f.bizVersion; bad(f);
  // Commercial vehicles from the questionnaire are held to the same shape…
  ok(form({ coverageCodes: ['auto'], commercialVehicles: [{ year: '2020', make: 'Ford' }] }), 'commercial');
  bad(form({ coverageCodes: ['auto'], commercialVehicles: [{ year: { y: 1 } }] }), 'commercial');
  // …and the old commercial request (contact only) still goes through.
  check(body('commercial', { firstName: 'Ana', lastName: 'Ruiz', source: 'safehouseins.com/quote' }));
});

test('business waits for AMS_REQUEST_LINES=1; commercial goes to the AMS as before', () => {
  const on = { AMS_DOCS_URL: 'https://ams.example/web-docs', AMS_DOCS_SECRET: 's' };
  assert.equal(amsQuoteOn(on, { line: 'business', is_test: 0 }), false);
  assert.equal(amsQuoteOn({ ...on, AMS_REQUEST_LINES: '1' }, { line: 'business', is_test: 0 }), true);
  assert.equal(amsQuoteOn(on, { line: 'commercial', is_test: 0 }), true);
  assert.equal(amsQuoteOn(on, { line: 'business', is_test: 1 }), false);
});

test('the agent page lays the answers out by screen, with the questions’ words', async () => {
  const e = env({ AGENT_LINK_ONLY: '1' }), f = mailer();
  const r = await post(e, body('business'), f);
  const row = e.DB.raw.prepare('SELECT * FROM quote_requests').get();
  const page = await agent(new Request(ORIGIN + '/agent/requests/' + r.body.id + '?k=' + row.view_key), e);
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Coverages requested/);
  assert.match(html, /Workers’ compensation<\/h2>/);
  assert.match(html, /Legal name of the business/i);
  assert.match(html, /\$310,000/);
  assert.match(html, /HVAC technician/);
  assert.ok(html.indexOf('The business') < html.indexOf('Size of the business'), 'in questionnaire order');
});

test('the customer confirmation names the line in both languages', () => {
  for (const lang of ['en', 'es']) {
    const m = customerEmail({ id: 'SH-261217-ABCDEF', line: 'business', lang, first_name: 'Ana', created_at: '2026-12-17T18:00:00Z' });
    assert.match(m.html, lang === 'es' ? /Seguro para negocios/ : /Business insurance/);
    assert.ok(!/Ruiz HVAC/.test(m.html));
  }
});

test('the AMS copy carries the answers in order, under their questions', async () => {
  const { amsQuoteBody } = await import('../quote-ams.js');
  const f = form({ property: { wallsWood: 'No', roofWood: 'Yes', construction: 'Joisted masonry (brick or block walls, wood roof)' } });
  const b = amsQuoteBody({ id: 'SH-1', line: 'business', lang: 'en', created_at: 't', form_json: JSON.stringify(f) });
  const L = b.layout;
  assert.equal(L.v, 1);
  assert.deepEqual(L.coverages, ['General liability', "Workers' compensation"]);
  const titles = L.sections.map((s) => s.title);
  assert.ok(titles.indexOf('Tell us about your business') < titles.indexOf('The business'), titles.join(' | '));
  const biz = L.sections.find((s) => s.title === 'The business');
  assert.deepEqual(biz.rows.find((r) => r[0] === 'Type of business entity'), ['Type of business entity', 'LLC']);
  const size = L.sections.find((s) => s.rows.some((r) => r[1] === '$850,000'));
  assert.ok(size, 'money shown with $ and commas');
  const owners = L.sections.flatMap((s) => s.lists).find((l) => l.title === 'Owners, partners and officers');
  assert.deepEqual(owners.items[0][0], ['Full name', 'Ana Ruiz']);
  const space = L.sections.find((s) => s.rows.some((r) => r[0].startsWith('Construction class')));
  assert.ok(space && space.rows.some((r) => r[1] === 'Joisted masonry (brick or block walls, wood roof)'));
  // An answer the schema does not know is kept, by name, under "other".
  const old = amsQuoteBody({ id: 'SH-2', line: 'business', form_json: JSON.stringify(form({ size: { oldField: 'x' } })) });
  assert.deepEqual(old.layout.other, [['size · oldField', 'x']]);
  // Not a business request: no layout.
  assert.ok(!('layout' in amsQuoteBody({ id: 'SH-3', line: 'car', form_json: '{}' })));
});

test('what the visitor left for later reaches the agent and the AMS in words, first', async () => {
  const { bizLayout } = await import('../biz-layout.js');
  const f = form({ missingAnswers: 'yearStarted;commercialVehicles#2.make;owners;nonsense' });
  check(body('business', f));
  const first = bizLayout(f).sections[0];
  assert.equal(first.title, 'Still to ask the customer');
  const all = JSON.stringify(first.rows);
  assert.match(all, /Year/); assert.match(all, /Vehicles? 2 — Make/i); assert.ok(!/nonsense|yearStarted/.test(all));
  assert.ok(!JSON.stringify(bizLayout(form())).includes('Still to ask'));
  const e = env({ AGENT_LINK_ONLY: '1' });
  const r = await post(e, body('business', f), mailer());
  const row = await e.DB.prepare('SELECT view_key FROM quote_requests WHERE id = ?').bind(r.body.id).first();
  const html = await (await agent(new Request(ORIGIN + '/agent/requests/' + r.body.id + '?k=' + row.view_key), e)).text();
  assert.match(html, /Still to ask the customer/);
});
