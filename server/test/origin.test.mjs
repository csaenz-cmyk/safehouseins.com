// node --test server/test/
// Where a request came from (assets/sh-track.js → body.origin): kept as a
// small set of plain fields, shown to the agent, passed to the AMS — and the
// request form's eight lines reach the AMS only behind AMS_REQUEST_LINES.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './fakes.mjs';
import { submit, originOf } from '../quote-request.js';
import { amsQuoteOn, amsQuoteBody } from '../quote-ams.js';

const ORIGIN = 'https://staging-x.safehouse-site.pages.dev';
let n = 0;
function body(line, over = {}) {
  n++;
  return {
    idemKey: 'o-' + String(n).padStart(4, '0') + '-abcdefghijklmnop',
    line, lang: 'es', website: '',
    contact: { firstName: 'Ana', lastName: 'Ruiz', phone: '(915) 555-0142', email: 'ana@example.com' },
    form: { firstName: 'Ana', lastName: 'Ruiz', request: { businessName: 'Ruiz Hauling', zip: '79925', state: 'TX' } },
    consents: {
      notice: { text: 'By selecting…', version: '2026-11-12' },
      sms: { accepted: false, text: '' },
      marketing: { accepted: false, text: 'I agree…', version: '2026-11-12' },
    },
    ...over,
  };
}
const env = (over = {}) => ({ DB: fakeD1(), MAIL_FROM: 'Safe House <solicitudes@avisos.safehouseins.com>', CF_EMAIL_TOKEN: 't', CF_ACCOUNT_ID: 'acc', ...over });
function mailer() {
  const sent = [];
  const f = async (url, init) => { sent.push({ url, headers: init && init.headers, body: init && init.body }); return new Response('{"success":true,"ok":true}'); };
  f.sent = sent;
  return f;
}
const post = (e, b, f) => submit(new Request(ORIGIN + '/api/quote-request', {
  method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.30' },
  body: JSON.stringify(b),
}), e, f).then(async (r) => ({ status: r.status, body: await r.json() }));

test('origin keeps only its own short, plain fields', () => {
  assert.equal(originOf(null), null);
  assert.equal(originOf('x'), null);
  assert.equal(originOf({ nothing: 'here' }), null);
  const o = originOf({
    page: '/es/business-insurance/trucking-insurance/?utm_source=x#top', landing: '/es/texas/',
    referrer: 'https://www.Google.com/search?q=seguro+de+ana+ruiz', channel: 'organic',
    utm_source: 'newsletter<script>', utm_campaign: 'x'.repeat(500), click_id: 'gclid',
    email: 'ana@example.com', nested: { a: 1 }, utm_term: 42,
  });
  assert.deepEqual(Object.keys(o).sort(), ['channel', 'click_id', 'landing', 'page', 'referrer', 'utm_campaign', 'utm_source']);
  assert.equal(o.page, '/es/business-insurance/trucking-insurance/');
  assert.equal(o.referrer, 'www.google.com');           // a host, never the search that was typed
  assert.equal(o.utm_source, 'newsletterscript');
  assert.equal(o.utm_campaign.length, 120);
  assert.equal(originOf({ page: 'https://evil.example/x' }), null);       // a path on this site, or nothing
  assert.equal(originOf({ click_id: 'Cj0KCQ-the-actual-click-value' }), null);
  for (const k of ['gbraid', 'wbraid', 'ttclid']) assert.deepEqual(originOf({ click_id: k }), { click_id: k });
});

test('a request is saved with its origin, and the notice does not carry it', async () => {
  const e = env(), f = mailer();
  const r = await post(e, body('trucking', { origin: { page: '/es/business-insurance/trucking-insurance/', landing: '/es/texas/', referrer: 'www.google.com', channel: 'organic', utm_source: 'gbp' } }), f);
  assert.equal(r.status, 200);
  const row = e.DB.raw.prepare('SELECT * FROM quote_requests WHERE id = ?').get(r.body.id);
  assert.deepEqual(JSON.parse(row.origin_json), { page: '/es/business-insurance/trucking-insurance/', landing: '/es/texas/', referrer: 'www.google.com', channel: 'organic', utm_source: 'gbp' });
  assert.ok(!f.sent.map((m) => String(m.body)).join('').includes('trucking-insurance/'), 'the email says nothing about the visit');
});

test('a request without an origin, or with a broken one, is still taken', async () => {
  for (const origin of [undefined, null, 'nope', [], { page: 5 }]) {
    const e = env(), f = mailer();
    const r = await post(e, body('gl', origin === undefined ? {} : { origin }), f);
    assert.equal(r.status, 200);
    assert.equal(e.DB.raw.prepare('SELECT origin_json FROM quote_requests WHERE id = ?').get(r.body.id).origin_json, null);
  }
});

test('the AMS copy carries the origin; request lines go only behind the switch', async () => {
  const ams = { AMS_QUOTE_URL: 'https://ams.example/web-quote', AMS_DOCS_SECRET: 's' };
  assert.equal(amsQuoteOn(ams, { line: 'car' }), true);
  assert.equal(amsQuoteOn(ams, { line: 'trucking' }), false);
  assert.equal(amsQuoteOn({ ...ams, AMS_REQUEST_LINES: '1' }, { line: 'trucking' }), true);
  assert.equal(amsQuoteOn({ ...ams, AMS_REQUEST_LINES: '1' }, { line: 'trucking', is_test: 1 }), false);
  assert.equal(amsQuoteOn({ ...ams, AMS_REQUEST_LINES: '1' }, { line: 'boats' }), false);

  const e = env({ ...ams, AMS_REQUEST_LINES: '1' }), f = mailer();
  const r = await post(e, body('mobilehome', { origin: { page: '/mobile-home-insurance/', channel: 'direct' } }), f);
  assert.equal(r.status, 200);
  const call = f.sent.find((m) => m.url === ams.AMS_QUOTE_URL);
  assert.ok(call, 'sent to the AMS');
  const sent = JSON.parse(call.body);
  assert.equal(sent.line, 'mobilehome');
  assert.equal(sent.lang, 'es');
  assert.deepEqual(sent.origin, { page: '/mobile-home-insurance/', channel: 'direct' });
  assert.equal(sent.form.request.businessName, 'Ruiz Hauling');
  assert.equal(e.DB.raw.prepare('SELECT ams_status FROM quote_requests WHERE id = ?').get(r.body.id).ams_status, 'sent');
  // and with no origin the field is simply absent
  assert.ok(!('origin' in amsQuoteBody({ id: 'SH-261215-ABCDEF', line: 'car', form_json: '{}' })));
});
