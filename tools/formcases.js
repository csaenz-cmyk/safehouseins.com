/* Mistakes the forms once made, each one walked again in a real browser. Every
   case here sent a wrong answer to the agent, lost what somebody had typed, or
   left them in front of a button that did nothing.

     NODE_PATH=/opt/node22/lib/node_modules node tools/formcases.js

   Starts tools/devserver.mjs itself. Requests are caught in the browser and
   read there; only the last cases reach the local server. */
'use strict';
const { chromium } = require('playwright');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const json = (o) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
const at = (p) => p.evaluate(() => { const s = document.querySelector('.step.on').dataset.step; return s === 'biz' ? document.querySelector('.bq').dataset.page : s; });
const on = (s) => '.step.on ' + s;

(async () => {
  const S = await (await import('./devserver.mjs')).start(0), base = 'http://localhost:' + S.port;
  const b = await chromium.launch();

  // A visitor: `sent` fills with each request's body, answered by `reply`.
  async function visit(url, reply) {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(); p.setDefaultTimeout(5000);
    p.sent = []; p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
    p.reply = reply || (() => json({ ok: true, id: 'SH-261222-AAAAAA' }));
    await p.route('**/api/quote-request', (r) => { if (r.request().method() !== 'POST') return r.continue();
      p.sent.push(r.request().postDataJSON()); return r.fulfill(p.reply(p.sent.length)); });
    if (url) await p.goto(base + url);
    return p;
  }
  // A business request half done, opened on `page` through the first screen's offer.
  async function draft(d) {
    const p = await visit('/quote.html');
    await p.evaluate((x) => localStorage.setItem('shq-biz-v1', JSON.stringify(x)),
      { v: 1, mode: 'business', cov: [], a: {}, contact: {}, at: new Date().toISOString(), ...d });
    await p.reload(); await p.click('#bizResumeBtn'); await p.waitForSelector('.bq');
    return p;
  }
  const next = async (p) => { await p.click(on('[data-bq=next], ' + on('[data-bq=review], ') + on('[data-next]'))); await p.waitForTimeout(80); };
  const until = async (p, s) => { for (let n = 0; n < 30 && await at(p) !== s; n++) await next(p); };
  const contact = async (p, tel) => { for (const [k, v] of [['cfn', 'Ana'], ['cln', 'Prueba'], ['cph', tel || '9155550100'], ['cem', 'test@example.com']]) await p.fill('#' + k, v); };
  const send = async (p) => { const n = p.sent.length; for (let i = 0; i < 3 && p.sent.length === n; i++) { await p.click('#submit'); await p.waitForTimeout(250); } return p.sent[p.sent.length - 1] || { form: {} }; };
  const pick = (p, n, v) => p.evaluate(([a, c]) => document.querySelector(`.step.on input[name="${a}"][value="${c}"]`).click(), [n, v]);

  const CASES = {
    async 'a coverage somebody unticked stays unticked'() {
      const p = await visit('/quote.html');
      await p.click('input[name=type][value=commercial] ~ .tx'); await until(p, 'coverages');
      await pick(p, 'bqcov', 'gl'); await pick(p, 'bqcov', 'auto');
      await until(p, 'contact'); await p.click('#back'); await until(p, 'contact');
      await contact(p); const r = await send(p);
      ok(String(r.form.coverageCodes) === 'gl' && r.line === 'business', 'only the coverage left ticked is sent: ' + r.form.coverageCodes);
      ok(!/commercialVehicles/.test(r.form.missingAnswers), 'no vehicles listed as missing');
      return p;
    },
    async 'a car started and left does not travel with a renters or home request'() {
      const p = await visit('/quote.html');
      await p.click('input[name=type][value=car] ~ .tx'); await p.click(on('[data-next]'));
      await pick(p, 'mDisc', 'Agree'); await p.click(on('[data-next]'));
      await p.fill('#addr', '100 Example Street'); await p.fill('#city', 'El Paso'); await p.selectOption('#st', 'TX'); await p.fill('#zip', '79938'); await p.selectOption('#res', { index: 1 });
      await p.click(on('[data-next]')); await p.evaluate(() => { document.querySelector('input[name=insured][value=yes]').click(); document.getElementById('pcar').value = 'Geico'; });
      await p.evaluate(() => { const v = document.querySelector('#drvList [data-f=first]'); if (v) v.value = 'Secreto'; });
      while (await at(p) !== 'type') await p.click('#back');
      await p.click('input[name=type][value=renters] ~ .tx'); await until(p, 'contact');
      await contact(p); const r = await send(p), f = r.form;
      ok(r.line === 'renters' && !('drivers' in f) && !('vehicles' in f) && !('priorCarrier' in f) && !('hasPriorInsurance' in f) && !('biLimit' in f), 'renters sends nothing of the car: ' + Object.keys(f).join(' '));
      ok(!('disclosure' in f), 'and no authorization nobody was asked for');
      return p;
    },
    async 'own or rent left blank is not "Renter"'() {
      const p = await visit('/quote.html');
      await p.click('input[name=type][value=home] ~ .tx'); await p.click(on('[data-next]')); await pick(p, 'mDisc', 'Agree');
      await until(p, 'contact'); await contact(p); const r = await send(p);
      ok(r.form.property && !('ownership' in r.form.property) && /Own or rent/.test(r.form.missingAnswers), 'blank, and listed as missing');
      ok(/Swimming pool/.test(r.form.missingAnswers) && /Claims in the last 5 years/.test(r.form.missingAnswers), 'the new home questions are listed too');
      return p;
    },
    async 'numbers with cents, decimals or a k'() {
      const p = await draft({ cov: ['gl'], page: 'size' });
      const id = 'revenueLast', box = '#bq-' + id;
      const as = async (t) => { await p.fill(box, t); await p.locator(box).blur(); return p.inputValue(box); };
      ok(await as('1500.50') === '$1,500', '1500.50 is $1,500'); ok(await as('$1,250,000') === '$1,250,000', '$1,250,000 stays');
      ok(await as('500k') === '$500,000', '500k is $500,000'); ok(await as('1.2 million') === '$1,200,000', '1.2 million is $1,200,000');
      await until(p, 'contact'); await contact(p); const r = await send(p);
      ok(JSON.stringify(r.form).includes('"' + id + '":"1200000"'), 'and is sent as a number');
      return p;
    },
    async 'what was asked because of a changed answer goes with it'() {
      const p = await draft({ cov: ['property'], page: 'location', a: { premises: 'We own the building', needBuilding: 'Yes', buildingValue: '500000', wallsWood: 'Yes' } });
      const flat = (o) => JSON.stringify(o), was = flat(await p.evaluate(() => SHBiz.payload()));
      await p.selectOption('#bq-premises', { index: await p.$eval('#bq-premises', (e) => [...e.options].findIndex((o) => /^No fixed/.test(o.value))) });
      const now = flat(await p.evaluate(() => SHBiz.payload()));
      ok(/500000/.test(was) && !/500000|buildingValue|needBuilding/.test(now), 'no building, no building value');
      const g = await draft({ cov: ['gl', 'auto'], page: 'coverages', a: { subs: 'Yes', subsCost: '1000' } });
      const a = flat(await g.evaluate(() => SHBiz.payload())); await pick(g, 'bqcov', 'gl');
      const z = flat(await g.evaluate(() => SHBiz.payload()));
      ok(/subsCost/.test(a) && !/subs/.test(z), 'no general liability, no subcontractors'); await p.context().close(); return g;
    },
    async 'the offer to pick up where you left stays on the first screen'() {
      const p = await visit('/quote.html');
      await p.evaluate(() => localStorage.setItem('shq-biz-v1', JSON.stringify({ v: 1, mode: 'commercial', cov: ['auto'], a: { legalName: 'Old' }, page: 'vehicles', contact: {}, at: new Date().toISOString() })));
      await p.reload(); await p.click('input[name=type][value=business] ~ .tx'); if (await at(p) === 'type') await p.click(on('[data-next]'));
      await p.waitForSelector('.bqres'); await next(p);
      ok(!await p.$('.bqres'), 'gone on the next one'); return p;
    },
    async 'the same request keeps its number, a changed one does not'() {
      const p = await draft({ cov: ['auto'], mode: 'commercial', page: 'review', a: { commercialVehicles: [{ make: 'Ford' }, { make: 'Ram' }] } });
      p.reply = (n) => (n < 3 ? { status: 502, contentType: 'application/json', body: '{"ok":false,"error":"mail"}' } : json({ ok: true, id: 'SH-261222-AAAAAA' }));
      await until(p, 'contact'); await contact(p); await send(p); await send(p);
      ok(p.sent[0].idemKey === p.sent[1].idemKey, 'pressed again: the same request');
      await p.click('#back'); await p.click('[data-go=vehicles]'); await p.click('[data-rm=commercialVehicles][data-ix="1"]'); await next(p); await until(p, 'contact');
      const r = await send(p);
      ok(r.idemKey !== p.sent[0].idemKey && r.form.commercialVehicles.length === 1, 'a vehicle removed: another one, without it'); return p;
    },
    async 'Enter on an earlier step is Continue'() {
      const p = await visit('/quote.html');
      await p.click('input[name=type][value=car] ~ .tx'); await p.click(on('[data-next]')); await pick(p, 'mDisc', 'Agree'); await p.click(on('[data-next]'));
      await p.fill('#addr', '100 Example Street'); await p.fill('#city', 'El Paso'); await p.selectOption('#st', 'TX'); await p.selectOption('#res', { index: 1 }); await p.fill('#zip', '7990'); await p.press('#zip', 'Enter'); await p.waitForTimeout(150);
      ok(await at(p) === 'address' && await p.isVisible('#e-address') && !p.sent.length, 'a short ZIP is pointed out there');
      await p.fill('#zip', '79938'); await p.press('#zip', 'Enter'); await p.waitForTimeout(250);
      ok(await at(p) === 'current', 'and with a good one it goes on'); return p;
    },
    async 'phone numbers'() {
      const p = await visit('/quote.html'); p.reply = () => ({ status: 502, contentType: 'application/json', body: '{"error":"x"}' });
      await p.click('input[name=type][value=renters] ~ .tx'); await until(p, 'contact'); await contact(p, '123 456 789 012 34');
      for (let i = 0; i < 2; i++) await p.click('#submit');
      ok(!p.sent.length && /\+52/.test(await p.textContent('#e-contact')), 'one that cannot be dialled is pointed out, with how to write it');
      for (const t of ['+52 656 123 4567', '915-555-0100 ext 12', '1 (915) 555-0100']) { await p.fill('#cph', t); const r = await send(p); ok(r.contact && r.contact.phone === t, t + ' goes through the page'); }
      return p;
    },
    async 'owners, vehicles and drivers open ready to fill in'() {
      const p = await draft({ cov: ['auto'], mode: 'commercial', page: 'vehicles' });
      ok((await p.$$('.bq .blk .fl')).length > 4, 'the first vehicle is there');
      await p.fill('#bq-commercialVehicles-0-make', 'Ford'); await p.click('[data-add]'); await p.click('[data-add]'); await p.fill('#bq-commercialVehicles-2-make', 'Ram');
      await until(p, 'contact'); await contact(p); const r = await send(p);
      ok(r.form.commercialVehicles.length === 2 && /commercialVehicles#2\./.test(r.form.missingAnswers) && !/commercialVehicles#3/.test(r.form.missingAnswers), 'an empty one between two goes, and the list of what is missing counts the same');
      return p;
    },
    async 'an error nobody can see does not hold Continue'() {
      const p = await draft({ cov: ['gl'], page: 'history', a: { claims: 'Yes', claimList: [{ date: '2030-01-01' }] } });
      await pick(p, 'claims', 'No'); await next(p);
      ok(await at(p) !== 'history', 'one press is enough'); return p;
    },
    async 'adding a vehicle on the "missing" screen keeps its group open'() {
      const p = await draft({ cov: ['auto'], mode: 'commercial', page: 'start' }); await until(p, 'missing');
      const g = p.locator('.bqgrp').filter({ has: p.locator('[data-add=commercialVehicles]') });
      if (!await g.evaluate((e) => e.open)) await g.locator('summary').click();
      await p.fill('#bq-commercialVehicles-0-make', 'Ford'); await p.click('[data-add=commercialVehicles]');
      ok(await p.isVisible('#bq-commercialVehicles-1-make') && await p.inputValue('#bq-commercialVehicles-0-make') === 'Ford', 'both vehicles in sight'); return p;
    },
    async 'the USDOT number'() {
      const asked = [], p = await draft({ cov: ['auto'], mode: 'commercial', page: 'dot' });
      await p.route('**/api/usdot*', (r) => { const n = new URL(r.request().url()).searchParams.get('n'); asked.push(n);
        return r.fulfill(json({ ok: true, found: true, company: { usdot: n, legalName: 'COMPANY ' + n, state: 'TX', city: 'EL PASO', active: true } })); });
      await p.locator('#bq-usdot').pressSequentially('USDOT 1234567'); await p.click('[data-bq=dotgo]'); await p.click('[data-bq=dotyes]');
      ok(asked[0] === '1234567', 'typed as on the truck: ' + asked[0]);
      await p.fill('#bq-usdot', '7654321'); await p.click('[data-bq=dotgo]'); await p.click('[data-bq=dotyes]');
      const r = await p.evaluate(() => SHBiz.payload());
      ok(r.business.legalName === 'COMPANY 7654321', 'another number brings the other company: ' + r.business.legalName); return p;
    },
    async 'the check on the review page can be reached inside the dialog'() {
      const p = await visit(); let sent = null;
      await p.route('**/api/quote-request', (r) => r.fulfill(json({ turnstileSiteKey: 'k' })));
      await p.route('**/turnstile/v0/api.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.turnstile={n:0,render:function(s,o){var e=document.createElement('button');e.type='button';e.id='tsStub';e.textContent='human';e.onclick=function(){o.callback('token')};document.querySelector(s).appendChild(e);return ++this.n},remove:function(){document.querySelector('#tsBox').innerHTML=''},reset:function(){}};__shTs();` }));
      await p.route('**/api/feedback', (r) => { sent = r.request().postDataJSON(); return r.fulfill(json({ ok: true, id: 'R1' })); });
      await p.goto(base + '/review.html'); await p.click('#rvBad'); await p.waitForSelector('#tsStub'); await p.click('[data-back]');
      await p.click('#rvGood'); await p.waitForSelector('dialog #tsStub'); await p.evaluate(() => document.querySelector('input[name=gstars][value="5"]').click());
      await p.click('dialog #tsStub', { timeout: 3000 }); await p.click('dialog .rv-send'); await p.waitForTimeout(300);
      ok(sent && sent.turnstile === 'token', 'tapped, and the answer goes with it'); return p;
    },
    async 'an old business link keeps its campaign'() {
      const p = await visit('/request.html?line=gl&utm_source=google&gclid=abc'); await p.waitForURL(/quote\.html/);
      ok(/type=business/.test(p.url()) && /utm_source=google/.test(p.url()) && /gclid=abc/.test(p.url()) && !/line=/.test(p.url()), p.url().replace(base, '')); return p;
    },
    async 'a phone in Mexico, all the way to the agent'() {
      const p = await visit('/es/quote.html'); await p.unroute('**/api/quote-request');
      await p.click('input[name=type][value=renters] ~ .tx'); await until(p, 'contact'); await contact(p, '+52 656 123 4567');
      await p.click('#submit'); await p.click('#submit'); await p.waitForFunction(() => document.querySelector('.step.on').dataset.step === 'done', null, { timeout: 8000 }).catch(() => {});
      const r = S.env.DB.raw.prepare('SELECT * FROM quote_requests ORDER BY created_at DESC').all()[0] || {};
      const page = await (await fetch(base + '/agent/requests/' + r.id + '?k=' + r.view_key)).text();
      ok(r.phone === '526561234567' && page.includes('+52 656-123-4567'), 'saved and shown as +52 656-123-4567');
      ok(!page.includes('Authorization to quote') && !page.includes('50/100'), 'the agent page shows no answer the visitor was not asked for'); return p;
    },
  };
  const todo = Object.entries(CASES).filter(([n]) => !process.env.ONLY || n.includes(process.env.ONLY));
  await Promise.all([0, 1, 2].map(async () => {
    for (let c = todo.shift(); c; c = todo.shift()) {
      const [n, f] = c; let p = null;
      try { p = await f(); if (p.errs.length) ok(false, n + ': script error ' + p.errs[0]); console.log('  ^    ' + n); }
      catch (e) { ok(false, n + ': ' + String(e).split('\n').slice(0, 2).join(' ')); }
      if (p) await p.context().close();
    }
  }));
  await b.close();
  console.log(fails ? fails + ' failed' : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
