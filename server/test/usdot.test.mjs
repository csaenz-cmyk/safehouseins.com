// node --test server/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { usdot } from '../usdot.js';

const ROW = { dot_number: '300571', legal_name: 'EXAMPLE FREIGHT  INC', dba_name: 'EXAMPLE <b>', status_code: 'A', phy_street: '1 TEST ST',
  phy_city: 'EL PASO', phy_state: 'TX', phy_zip: '79925-1234', power_units: '4', total_drivers: '5', docket1prefix: 'MC', docket1: '203504',
  phone: '9155550100', email_address: 'x@example.com', company_officer_1: 'SOMEONE' };
const ask = async (q, reply, headers = {}) => {
  const calls = [];
  const f = async (u, i) => { calls.push({ u, i }); return typeof reply === 'function' ? reply() : new Response(JSON.stringify(reply)); };
  const r = await usdot(new Request('https://x.test/api/usdot?n=' + q, { headers }), {}, f);
  return { status: r.status, body: await r.json(), calls };
};

test('a registered company comes back with what the form uses, and no phone, email or officer', async () => {
  const r = await ask('300571', [ROW]);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.company, { usdot: '300571', legalName: 'EXAMPLE FREIGHT INC', dba: 'EXAMPLE b', active: true, street: '1 TEST ST',
    city: 'EL PASO', state: 'TX', zip: '79925', trucks: '4', drivers: '5', mc: '203504' });
  assert.ok(!/9155550100|example\.com|SOMEONE/.test(JSON.stringify(r.body)));
  assert.match(r.calls[0].u, /dot_number=300571$/);
});
test('an unknown number, or a record for another one, is "not found"', async () => {
  assert.deepEqual((await ask('1', [])).body, { found: false });
  assert.deepEqual((await ask('2', [ROW])).body, { found: false });
});
test('anything but digits is refused before asking', async () => {
  for (const q of ['', 'abc', '0', '123456789', "1'%20or%201=1", '1%26x=2']) {
    const r = await ask(q, [ROW]);
    assert.equal(r.status, 400, q); assert.equal(r.calls.length, 0);
  }
});
test('another site may not use it, and a source that fails is a plain 502', async () => {
  assert.equal((await ask('300571', [ROW], { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await ask('300571', () => new Response('x', { status: 429 }))).status, 502);
  assert.equal((await ask('300571', () => { throw new Error('down'); })).status, 502);
  assert.equal((await ask('300571', { error: true })).status, 502);
});
