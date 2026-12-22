import test from 'node:test';
import assert from 'node:assert/strict';
import { phoneDigits, phoneOk, phoneText } from '../phone.js';
import { amsQuoteBody } from '../quote-ams.js';

test('a phone an agent can call: ten digits, or Mexico with its 52', () => {
  for (const [typed, digits] of [['(915) 555-0100', '9155550100'], ['1 915 555 0100', '9155550100'], ['915-555-0100 ext 12', '9155550100'],
    ['915-555-0100 x12', '9155550100'], ['+52 656 123 4567', '526561234567'], ['+52 1 656 123 4567', '526561234567']]) {
    assert.equal(phoneDigits(typed), digits, typed);
    assert.ok(phoneOk(digits), typed);
  }
  for (const typed of ['', '555-0100', '12345678901234', '+44 20 7946 0958']) assert.ok(!phoneOk(phoneDigits(typed)), typed);
  assert.equal(phoneText('9155550100'), '915-555-0100');
  assert.equal(phoneText('526561234567'), '+52 656-123-4567');
});

test('the AMS copy never turns a number in Mexico into one in the United States', () => {
  const rec = { id: 'SH-261222-ABC234', line: 'renters', phone: '526561234567', form_json: JSON.stringify({ phone: '+52 656 123 4567', notes: 'Call after 5' }) };
  const mx = amsQuoteBody(rec);
  assert.equal(mx.contact.phone, ''); assert.equal(mx.form.phone, '');
  assert.equal(mx.form.notes, 'Phone in Mexico: +52 656-123-4567\nCall after 5');
  const us = amsQuoteBody({ ...rec, phone: '9155550100', form_json: '{"phone":"915-555-0100"}' });
  assert.equal(us.contact.phone, '9155550100'); assert.ok(!('notes' in us.form));
});
