// node --test server/test/*.test.mjs
// Customer feedback (/review → /api/feedback): private answers, a notice for
// the bad ones, and the panel's Reseñas tab. Nothing leaves this machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './fakes.mjs';
import { feedback, checkFeedback, feedbackNotice } from '../feedback.js';
import { admin } from '../admin.js';

const HOST = 'https://staging-x.safehouse-site.pages.dev';
let n = 0;
const env = (over = {}) => ({ DB: fakeD1(), MAIL_FROM: 'Safe House <s@example.test>', RESEND_API_KEY: 'k',
  PANEL_MODE: 'staging', PANEL_PASSWORD: 'pw-for-tests-123', ALLOW_TEST_HEADER: '1', ...over });
function body(over = {}) {
  n++;
  return { idemKey: 'fb-' + String(n).padStart(4, '0') + '-abcdefghijklmnop', verdict: 'bad', stars: 2, comment: 'Nadie me regresó la llamada',
    name: 'Ana Ruiz', phone: '(915) 555-0000', callMe: true, agent: 'maria-lopez', lang: 'es', website: '', ...over };
}
function mailer() {
  const sent = [];
  const f = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response('{"id":"x"}'); };
  f.sent = sent; return f;
}
const post = (e, b, f, headers = {}) => feedback(new Request(HOST + '/api/feedback', {
  method: 'POST', headers: { Origin: HOST, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.' + (n % 250), ...headers },
  body: typeof b === 'string' ? b : JSON.stringify(b),
}), e, f).then(async (r) => ({ status: r.status, body: await r.json() }));

test('a bad answer is saved privately and the agency is told — without the comment or the phone', async () => {
  const e = env(), f = mailer();
  const r = await post(e, body(), f);
  assert.equal(r.status, 200);
  assert.match(r.body.id, /^FB-\d{6}-[A-Z0-9]{6}$/);
  const row = e.DB.raw.prepare('SELECT * FROM feedback WHERE id = ?').get(r.body.id);
  assert.equal(row.verdict, 'bad');
  assert.equal(row.stars, 2);
  assert.equal(row.comment, 'Nadie me regresó la llamada');
  assert.equal(row.call_me, 1);
  assert.equal(row.agent, 'maria-lopez');
  assert.equal(row.notice_status, 'sent');
  assert.equal(f.sent.length, 1);
  const m = f.sent[0];
  assert.deepEqual(m.to, ['contact@safehouseins.com']);
  assert.match(m.subject, /Unhappy customer FB-.* 2\/5 .* Ana Ruiz/);
  assert.ok(m.text.includes(HOST + '/admin#review/' + r.body.id));
  assert.ok(!/Nadie me regres|555/.test(m.text + m.html), 'no comment, no phone in the email');
});

test('a good answer is saved; no email unless FEEDBACK_NOTIFY=all', async () => {
  const e = env(), f = mailer();
  const r = await post(e, body({ verdict: 'good', stars: 5, comment: '', phone: '', callMe: false }), f);
  assert.equal(r.status, 200);
  assert.equal(f.sent.length, 0);
  assert.equal(e.DB.raw.prepare('SELECT notice_status FROM feedback WHERE id = ?').get(r.body.id).notice_status, 'not-needed');
  const e2 = env({ FEEDBACK_NOTIFY: 'all' }), f2 = mailer();
  await post(e2, body({ verdict: 'good', stars: 4, comment: '', phone: '', callMe: false }), f2);
  assert.equal(f2.sent.length, 1);
  assert.match(f2.sent[0].subject, /^Feedback FB-/);
});

test('what the server refuses', () => {
  const bad = (o, code) => assert.throws(() => checkFeedback({ verdict: 'bad', stars: 3, comment: 'algo', ...o }), (e) => e.code === code);
  bad({ verdict: 'meh' }, 'verdict');
  bad({ stars: 0 }, 'stars');
  bad({ stars: 6 }, 'stars');
  bad({ stars: 2.5 }, 'stars');
  bad({ comment: '' }, 'comment');
  bad({ phone: '123' }, 'phone');
  bad({ callMe: true, phone: '' }, 'phone');
  assert.equal(checkFeedback({ verdict: 'good', stars: 5 }).comment, '', 'a good one needs no comment');
  assert.equal(checkFeedback({ verdict: 'good', stars: 5, agent: '<script>' }).agent, '', 'agent slug or nothing');
  assert.equal(checkFeedback({ verdict: 'good', stars: 5, callMe: true }).callMe, false, 'a call is only for a bad one');
});

test('same press twice: one answer, one email; honeypot and other sites get nothing', async () => {
  const e = env(), f = mailer();
  const b = body();
  const a1 = await post(e, b, f), a2 = await post(e, b, f);
  assert.equal(a1.body.id, a2.body.id);
  assert.equal(f.sent.length, 1);
  const hp = await post(e, body({ website: 'http://spam' }), f);
  assert.equal(hp.status, 200);
  assert.equal(e.DB.raw.prepare('SELECT COUNT(*) AS n FROM feedback').get().n, 1, 'the honeypot saves nothing');
  const other = await feedback(new Request(HOST + '/api/feedback', { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: JSON.stringify(body()) }), e, f);
  assert.equal(other.status, 403);
  assert.equal(f.sent.length, 1);
});

test('a test answer is marked and sends nothing; the limit per connection holds', async () => {
  const e = env(), f = mailer();
  const t = await post(e, body(), f, { 'X-Quote-Test': '1' });
  assert.equal(e.DB.raw.prepare('SELECT is_test, notice_status FROM feedback WHERE id = ?').get(t.body.id).notice_status, 'test');
  assert.equal(f.sent.length, 0);
  let last;
  for (let i = 0; i < 8; i++) last = await post(e, body(), f, { 'CF-Connecting-IP': '198.51.100.1' });
  assert.equal(last.status, 429);
});

test('the panel lists them, bad first to attend, and marks one handled', async () => {
  const e = env(), f = mailer();
  const bad1 = await post(e, body(), f);
  await post(e, body({ verdict: 'good', stars: 5, comment: 'Excelente', phone: '', callMe: false }), f);
  const login = await admin(new Request(HOST + '/api/admin/login', { method: 'POST', headers: { 'X-Panel': '1', Origin: HOST, 'Content-Type': 'application/json' }, body: '{"password":"pw-for-tests-123"}' }), e);
  const cookie = (login.headers.get('Set-Cookie') || '').split(';')[0];
  const p = (path, init = {}) => admin(new Request(HOST + '/api/admin' + path, { ...init, headers: { Cookie: cookie, 'X-Panel': '1', Origin: HOST, 'Content-Type': 'application/json' } }), e, f);
  const all = await (await p('/feedback?show=all')).json();
  assert.equal(all.feedback.length, 2);
  assert.equal(all.summary.n, 2);
  assert.equal(all.summary.avg, 3.5);
  assert.equal(all.openBad, 1);
  const only = await (await p('/feedback?show=pending&verdict=bad')).json();
  assert.equal(only.feedback.length, 1);
  const one = await (await p('/feedback/' + bad1.body.id)).json();
  assert.equal(one.feedback.comment, 'Nadie me regresó la llamada');
  assert.ok(!('ip_hash' in one.feedback) && !('idem_key' in one.feedback));
  const put = await p('/feedback/' + bad1.body.id + '/handled', { method: 'PUT', body: JSON.stringify({ handled: true, note: 'Le llamé' }) });
  assert.equal(put.status, 200);
  const after = await (await p('/feedback/' + bad1.body.id)).json();
  assert.ok(after.feedback.handled_at);
  assert.equal(after.feedback.handled_note, 'Le llamé');
  assert.equal((await (await p('/feedback')).json()).openBad, 0);
  const anon = await admin(new Request(HOST + '/api/admin/feedback'), e);
  assert.ok(anon.status === 401 || anon.status === 403);
});

test('the notice escapes what a customer typed as a name', () => {
  const m = feedbackNotice({ id: 'FB-261212-ABCDEF', verdict: 'bad', stars: 1, name: '<img src=x>', call_me: 0, lang: 'en' }, 'https://x/admin#review/FB', '');
  assert.ok(!m.html.includes('<img src=x>'));
});
