// node --test server/test/
// The short request form (/request/): the eight lines with no online
// questionnaire. Saved and announced like any quote request, never sent to the
// AMS, and never with the visitor's answers in the email.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './fakes.mjs';
import { submit, check, LINES } from '../quote-request.js';
import { REQUEST_LINES, QUOTE_LINES, BIZ_LINES, LINE_EN } from '../lines.js';
import { amsQuoteOn } from '../quote-ams.js';
import { customerEmail } from '../customer-email.js';
import { agent } from '../agent.js';

const ORIGIN = 'https://staging-x.safehouse-site.pages.dev';
let n = 0;
function body(line, over = {}) {
  n++;
  return {
    idemKey: 'r-' + String(n).padStart(4, '0') + '-abcdefghijklmnop',
    line, lang: 'en', website: '',
    contact: { firstName: 'Ana', lastName: 'Ruiz', phone: '(915) 555-0142', email: 'ana@example.com' },
    form: { firstName: 'Ana', lastName: 'Ruiz', source: 'request-form', preferredLanguage: 'en',
      request: { businessName: 'Ruiz Landscaping', zip: '79925', state: 'TX', employees: '3', needBy: 'This week' },
      notes: 'Landlord asks for a certificate.' },
    consents: {
      notice: { text: 'By selecting…', version: '2026-11-12' },
      sms: { accepted: false, text: '' },
      marketing: { accepted: false, text: 'I agree to receive promotional…', version: '2026-11-12' },
    },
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
  method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.20' },
  body: JSON.stringify(b),
}), e, f).then(async (r) => ({ status: r.status, body: await r.json() }));

test('every line has a name for the agency and for the customer, in both languages', () => {
  assert.deepEqual(LINES, [...QUOTE_LINES, ...REQUEST_LINES, ...BIZ_LINES]);
  for (const line of LINES) {
    assert.ok(LINE_EN[line], line);
    for (const lang of ['en', 'es']) {
      const m = customerEmail({ id: 'SH-261215-ABCDEF', line, lang, first_name: 'Ana', created_at: '2026-12-15T18:00:00Z' });
      assert.ok(JSON.stringify(m).length > 500, line + ' ' + lang);
    }
  }
});

test('each request line is saved and announced', async () => {
  for (const line of REQUEST_LINES) {
    const e = env(), f = mailer();
    const r = await post(e, body(line), f);
    assert.equal(r.status, 200, line);
    const row = e.DB.raw.prepare('SELECT * FROM quote_requests').get();
    assert.equal(row.line, line);
    assert.equal(row.delivery, 'sent');
    assert.equal(JSON.parse(row.form_json).request.businessName, 'Ruiz Landscaping');
    // The notice never carries what the person typed.
    const mail = f.sent.map((s) => String(s.body)).join(' ');
    assert.ok(!mail.includes('Ruiz Landscaping'), line);
    assert.ok(!mail.includes('79925'), line);
    assert.ok(!mail.includes('Landlord asks'), line);
    assert.ok(mail.includes(LINE_EN[line].replace(/'/g, "'")) || mail.includes(r.body.id), line);
  }
});

test('a request line without its answers, or with nested answers, is refused', () => {
  const bad1 = body('gl'); delete bad1.form.request;
  assert.throws(() => check(bad1), (e) => e.code === 'form');
  const bad2 = body('mexico'); bad2.form.request.vehicle = { vin: 'x' };
  assert.throws(() => check(bad2), (e) => e.code === 'form');
  assert.equal(check(body('trucking')).line, 'trucking');
  assert.throws(() => check(body('flood')), (e) => e.code === 'line');
});

test('request lines are never copied to the AMS; the quote lines still are', async () => {
  const on = { AMS_DOCS_URL: 'https://ams.example/web-docs', AMS_DOCS_SECRET: 's' };
  for (const line of REQUEST_LINES) assert.equal(amsQuoteOn(on, { line, is_test: 0 }), false, line);
  for (const line of QUOTE_LINES) assert.equal(amsQuoteOn(on, { line, is_test: 0 }), true, line);
  const e = env(on), f = mailer();
  const r = await post(e, body('wc'), f);
  assert.equal(r.status, 200);
  assert.ok(!f.sent.some((s) => /ams\.example/.test(s.url)));
});

test('the agent page shows the request details', async () => {
  const e = env({ AGENT_LINK_ONLY: '1' }), f = mailer();
  const r = await post(e, body('bop'), f);
  const row = e.DB.raw.prepare('SELECT * FROM quote_requests').get();
  const page = await agent(new Request(ORIGIN + '/agent/requests/' + r.body.id + '?k=' + row.view_key), e);
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Business owners policy/);
  assert.match(html, /Request details/);
  assert.match(html, /Ruiz Landscaping/);
});
