// node --test server/test/
// A quote request, on to the AMS (server/quote-ams.js): sent once, after the
// request is received; never for a test request or without the settings; a
// failure is recorded and the panel sends it again. Nothing leaves this machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './fakes.mjs';
import { submit } from '../quote-request.js';
import { amsQuoteUrl, amsQuoteBody } from '../quote-ams.js';
import { admin } from '../admin.js';

const HOST = 'https://staging-x.safehouse-site.pages.dev';
const AMS = 'https://agentlogin.example.test/web-quote';
let n = 0;
function body(over = {}) {
  n++;
  return {
    idemKey: 'q-' + String(n).padStart(4, '0') + '-abcdefghijklmnop', line: 'car', lang: 'es', website: '',
    contact: { firstName: 'María', lastName: 'López', phone: '(915) 555-1234', email: 'maria@example.com' },
    form: { firstName: 'María', lastName: 'López', street: '100 Example Street', city: 'El Paso', zip: '79938',
      vehicles: [{ vin: '1HGCM82633A004352', year: 2019, make: 'Honda', model: 'Civic' }],
      drivers: [{ firstName: 'María', lastName: 'López', dob: '1990-05-12', licenseNumber: 'A1234567' }] },
    consents: {
      notice: { text: 'Al enviar…', version: '2026-11-12' },
      sms: { accepted: true, text: 'Acepto recibir mensajes…' },
      marketing: { accepted: false, text: 'Acepto recibir promociones…', version: '2026-11-12' },
    },
    ...over,
  };
}
const env = (over = {}) => ({ DB: fakeD1(), MAIL_FROM: 'Safe House <s@example.test>', RESEND_API_KEY: 'k',
  AMS_DOCS_URL: 'https://agentlogin.example.test/web-docs', AMS_DOCS_SECRET: 'shared-secret',
  PANEL_MODE: 'staging', PANEL_PASSWORD: 'pw-for-tests-123', ALLOW_TEST_HEADER: '1', ...over });

function net({ amsStatus = 200 } = {}) {
  const ams = [], mail = [];
  const f = async (url, init) => {
    if (String(url).startsWith(AMS)) { ams.push({ url, init, body: JSON.parse(init.body) }); return new Response('{}', { status: amsStatus }); }
    mail.push(url); return new Response('{"id":"x"}');
  };
  f.ams = ams; f.mail = mail; return f;
}
const post = (e, b, f, headers = {}) => submit(new Request(HOST + '/api/quote-request', {
  method: 'POST', headers: { Origin: HOST, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.' + (n % 200), ...headers },
  body: JSON.stringify(b),
}), e, f).then(async (r) => ({ status: r.status, body: await r.json() }));

test('the AMS address comes from the documents one, or its own setting', () => {
  assert.equal(amsQuoteUrl({ AMS_DOCS_URL: 'https://a.test/web-docs' }), 'https://a.test/web-quote');
  assert.equal(amsQuoteUrl({ AMS_DOCS_URL: 'https://a.test/web-docs/' }), 'https://a.test/web-quote');
  assert.equal(amsQuoteUrl({ AMS_QUOTE_URL: 'https://b.test/q', AMS_DOCS_URL: 'https://a.test/web-docs' }), 'https://b.test/q');
  assert.equal(amsQuoteUrl({ AMS_DOCS_URL: 'https://a.test/something-else' }), '', 'never guessed');
  assert.equal(amsQuoteUrl({}), '');
});

test('a received request goes to the AMS once, with the secret, the form as sent and the consents', async () => {
  const e = env(), f = net();
  const r = await post(e, body(), f);
  assert.equal(r.status, 200);
  assert.equal(f.ams.length, 1);
  const a = f.ams[0];
  assert.equal(a.init.headers['x-site-secret'], 'shared-secret');
  assert.equal(a.body.id, r.body.id);
  assert.equal(a.body.line, 'car');
  assert.equal(a.body.lang, 'es');
  assert.deepEqual(a.body.contact, { firstName: 'María', lastName: 'López', email: 'maria@example.com', phone: '9155551234' });
  assert.equal(a.body.form.vehicles[0].vin, '1HGCM82633A004352', 'the form untouched');
  assert.equal(a.body.consents.sms.accepted, true);
  assert.equal(a.body.consents.sms.text, 'Acepto recibir mensajes…');
  assert.ok(a.body.consents.sms.at);
  const row = e.DB.raw.prepare('SELECT ams_status, ams_error FROM quote_requests WHERE id = ?').get(r.body.id);
  assert.equal(row.ams_status, 'sent');
});

test('a repeat of the same press does not send it twice', async () => {
  const e = env(), f = net();
  const b = body();
  await post(e, b, f);
  await post(e, b, f);
  assert.equal(f.ams.length, 1);
});

test('the AMS being down never fails the visitor; it is recorded, and a repeat press retries', async () => {
  const e = env(), down = net({ amsStatus: 503 });
  const b = body();
  const r = await post(e, b, down);
  assert.equal(r.status, 200, 'the visitor is told it was received');
  let row = e.DB.raw.prepare('SELECT ams_status, ams_error FROM quote_requests WHERE id = ?').get(r.body.id);
  assert.equal(row.ams_status, 'failed');
  assert.equal(row.ams_error, 'HTTP 503');
  const up = net();
  await post(e, b, up);
  assert.equal(up.ams.length, 1);
  row = e.DB.raw.prepare('SELECT ams_status FROM quote_requests WHERE id = ?').get(r.body.id);
  assert.equal(row.ams_status, 'sent');
});

test('never for a test request, and never without the settings', async () => {
  const f = net();
  await post(env(), body(), f, { 'X-Quote-Test': '1' });
  await post(env({ AMS_DOCS_SECRET: '' }), body(), f);
  await post(env({ AMS_DOCS_URL: '' }), body(), f);
  assert.equal(f.ams.length, 0);
});

test('with waitUntil the copy goes after the answer', async () => {
  const e = env(), f = net();
  const waits = [];
  const r = await submit(new Request(HOST + '/api/quote-request', {
    method: 'POST', headers: { Origin: HOST, 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.7' }, body: JSON.stringify(body()),
  }), e, f, (p) => waits.push(p));
  assert.equal(r.status, 200);
  assert.equal(waits.length, 1);
  await Promise.all(waits);
  assert.equal(f.ams.length, 1);
});

test('the panel shows where it is and sends a failed one again', async () => {
  const e = env(), down = net({ amsStatus: 500 });
  const r = await post(e, body(), down);
  const login = await admin(new Request(HOST + '/api/admin/login', { method: 'POST', headers: { 'X-Panel': '1', Origin: HOST, 'Content-Type': 'application/json' }, body: '{"password":"pw-for-tests-123"}' }), e);
  const cookie = (login.headers.get('Set-Cookie') || '').split(';')[0];
  const p = (path, init = {}, f) => admin(new Request(HOST + '/api/admin' + path, { ...init, headers: { Cookie: cookie, 'X-Panel': '1', Origin: HOST, 'Content-Type': 'application/json' } }), e, f);
  const d = await (await p('/requests/' + r.body.id)).json();
  assert.equal(d.ams.status, 'failed');
  assert.equal(d.ams.on, true);
  assert.equal(d.ams.canSend, true);
  const up = net();
  const s = await p('/requests/' + r.body.id + '/ams', { method: 'POST', body: '{}' }, up);
  assert.equal(s.status, 200);
  assert.equal(up.ams.length, 1);
  assert.equal((await (await p('/requests/' + r.body.id)).json()).ams.status, 'sent');
  const anon = await admin(new Request(HOST + '/api/admin/requests/' + r.body.id + '/ams', { method: 'POST', headers: { 'X-Panel': '1', Origin: HOST } }), e, up);
  assert.ok(anon.status === 401 || anon.status === 403);
  assert.equal(up.ams.length, 1);
});

test('the body carries no IP and nothing the record does not hold', () => {
  const b = amsQuoteBody({ id: 'SH-1', line: 'car', lang: 'en', created_at: 't', first_name: 'A', last_name: 'B', email: 'e', phone: 'p',
    form_json: '{"x":1}', notice_text: 'n', notice_version: 'v', notice_at: 't', sms_consent: 0, marketing_consent: 1, marketing_version: 'm', ip_hash: 'h', view_key: 'k' });
  const s = JSON.stringify(b);
  assert.ok(!s.includes('"h"') && !s.includes('"k"'), 'no ip hash, no view key');
  assert.equal(b.consents.sms.accepted, false);
  assert.deepEqual(b.form, { x: 1 });
});
