import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fakeD1 } from './fakes.mjs';
import { visit, adStats, FLOWS, labelOf, code } from '../visits.js';

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 350.0';
const T = Date.parse('2026-12-22T18:00:00Z');
const id = (n) => String(n).padStart(32, '0');
const env = () => ({ DB: fakeD1(), AMS_DOCS_SECRET: 'shared' });
const send = (e, b, t = T, h = {}) => visit(new Request('https://x.test/api/visit', { method: 'POST', headers: { 'User-Agent': UA, 'Sec-Fetch-Site': 'same-origin', ...h },
  body: JSON.stringify({ campaign: 'ad1', content: 'spanish', source: 'facebook', medium: 'paid', lang: 'es', landing: '/es/quote', ...b }) }), e, t);
const stats = async (e, q = '', t = T, secret = 'shared') => { const r = await adStats(new Request('https://x.test/api/ad-stats' + q, { headers: secret ? { 'x-site-secret': secret } : {} }), e, t); return { status: r.status, body: await r.json() }; };
async function walk(e, v, steps, end, more = {}, t = T) {
  let n = 0;
  await send(e, { v: id(v), n: ++n, type: 'view', ...more }, t);
  for (const s of steps) await send(e, { v: id(v), n: ++n, type: 'step', step: s, product: 'car', ...more }, t);
  if (end) await send(e, { v: id(v), n: ++n, type: end, product: 'car', ...more }, t);
}

test('counts who opened, started, finished and left, and on which screen', async () => {
  const e = env(), old = T - 3600e3;
  await walk(e, 1, ['type', 'disclosure', 'address'], 'start', {}, old);
  await walk(e, 2, ['type', 'disclosure', 'address', 'contact'], 'submit', { content: 'english', lang: 'en' }, old);
  await walk(e, 3, [], '', {}, old);
  await walk(e, 4, ['type'], 'call', {}, T);
  const { body } = await stats(e, '?campaign=ad1');
  assert.deepEqual(body.totals, { visits: 4, opened: 3, started: 2, submitted: 1, called: 1, texted: 0, active: 1, left: 2 });
  const at = Object.fromEntries(body.screens.map((s) => [s.step, [s.reached, s.left]]));
  assert.deepEqual(at, { '': [1, 1], type: [3, 0], disclosure: [2, 0], address: [2, 1], contact: [1, 0] });
  assert.deepEqual(body.screens.map((s) => s.step), ['', 'type', 'disclosure', 'address', 'contact']);
  assert.equal(body.versions.find((x) => x.content === 'spanish').visits, 3);
  assert.equal(body.screensByVersion.english.find((s) => s.step === 'contact').reached, 1);
  const list = (await stats(e)).body.campaigns;
  assert.equal(list.length, 1); assert.equal(list[0].visits, 4);
  assert.equal(body.totals.visits, body.totals.submitted + body.totals.left + body.totals.active);
});

test('messages out of order or repeated do not move the last screen back', async () => {
  const e = env(), t = T - 3600e3;
  await send(e, { v: id(1), n: 4, type: 'step', step: 'address', product: 'car' }, t);
  await send(e, { v: id(1), n: 2, type: 'step', step: 'type', product: '' }, t);
  await send(e, { v: id(1), n: 1, type: 'view' }, t);
  await send(e, { v: id(1), n: 4, type: 'step', step: 'address', product: 'car' }, t);
  const { body } = await stats(e, '?campaign=ad1');
  assert.equal(body.totals.visits, 1);
  assert.deepEqual(body.screens.map((s) => [s.step, s.reached, s.left]), [['type', 1, 0], ['address', 1, 1]]);
});

test('a screen name inside another is still counted', async () => {
  const e = env();
  await send(e, { v: id(1), n: 1, type: 'step', step: 'biz:vehicles', product: 'business' });
  await send(e, { v: id(1), n: 2, type: 'step', step: 'vehicles', product: 'car' });
  assert.equal(e.DB.raw.prepare('SELECT seen FROM ad_visits').get().seen, '|biz:vehicles|vehicles|');
});

test('stores nothing but tags and names it knows', async () => {
  const e = env();
  await send(e, { v: id(1), n: 1, type: 'step', step: 'María Ruiz 915-555-0100', product: 'maria@example.com', landing: '/quote?email=maria@example.com', name: 'María', campaign: 'Ad 1 <b>' });
  const row = JSON.stringify(e.DB.raw.prepare('SELECT * FROM ad_visits').get());
  assert.doesNotMatch(row, /mar|555|example|<|iPhone/i);
  assert.match(row, /ad-1-b/);
  assert.equal(code('Navidad 2026'), 'navidad-2026');
});

test('refuses other sites, bots, bad messages and visits with no campaign', async () => {
  const e = env();
  assert.equal((await send(e, { v: id(1), n: 1, type: 'view' }, T, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await send(e, { v: id(1), n: 1, type: 'view', campaign: '' })).status, 400);
  assert.equal((await send(e, { v: 'x', n: 1, type: 'view' })).status, 400);
  assert.equal((await send(e, { v: id(1), n: 999, type: 'view' })).status, 400);
  assert.equal((await send(e, { v: id(1), n: 1, type: 'delete' })).status, 400);
  await send(e, { v: id(1), n: 1, type: 'view' }, T, { 'User-Agent': 'facebookexternalhit/1.1' });
  assert.equal((await stats(e)).body.campaigns.length, 0);
});

test('the numbers need the shared secret, and old rows go', async () => {
  const e = env();
  await send(e, { v: id(1), n: 1, type: 'view' }, T - 401 * 864e5);
  assert.equal((await stats(e, '', T, '')).status, 401);
  assert.equal((await stats(e, '', T, 'wrong')).status, 401);
  assert.equal((await stats({ DB: e.DB })).status, 503);
  assert.equal((await stats(e, '?from=2025-01-01')).status, 200);
  assert.equal(e.DB.raw.prepare('SELECT COUNT(*) n FROM ad_visits').get().n, 0);
  assert.equal((await stats(e, '?campaign=none')).body.totals.visits, 0);
});

test('every screen of the form is known here, in the same order', () => {
  const html = fs.readFileSync(new URL('../../quote.html', import.meta.url), 'utf8');
  const flow = (n) => [...html.match(new RegExp('\\b' + n + '=\\[([^\\]]+)\\]'))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(FLOWS.car, flow('AUTO_FULL'));
  assert.deepEqual(FLOWS.home, flow('HOME'));
  assert.deepEqual(FLOWS.renters, flow('RENT'));
  assert.deepEqual(FLOWS.moto, flow('MOTO'));
  for (const f of Object.values(FLOWS)) for (const s of f) assert.notEqual(labelOf(s), s, s + ' has no label');
});
