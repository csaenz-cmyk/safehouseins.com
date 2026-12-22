/* Every personal line on /quote, card to confirmation, in a real browser and
   both languages: car, home, motorcycle and renters. The business
   questionnaire has its own check (tools/bizbrowser.js) and the car form's
   finer points are in tools/i18nbrowser.js; this one is here so that no line
   is ever published without having been sent from start to finish.

     NODE_PATH=/opt/node22/lib/node_modules node tools/linesbrowser.js [url]

   With no url it starts tools/devserver.mjs itself and sends every case. With
   the address of a Staging preview it walks each line to the contact step and
   sends nothing. Each visit arrives as an ad click and the request must say so. */
'use strict';
const { chromium } = require('playwright');
const URL_ = (process.argv[2] || '').replace(/\/$/, '');
const AD = '?utm_source=facebook&utm_medium=paid_social&utm_campaign=prueba_enero&fbclid=SECRET-CLICK';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const TEXT = { first: 'Ana', last: 'Prueba', dob: '05121990', vin: '1HGCM82633A004352', addr: '100 Example Street',
  city: 'El Paso', zip: '79938', cfn: 'Ana', cln: 'Prueba', cph: '9155550100', cem: 'test@example.com' };

const SOON = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);

function guess(a) {
  if (TEXT[a.k]) return TEXT[a.k];
  if (/dob|birth/i.test(a.k)) return TEXT.dob;
  // Coverage starts ten days from now; the form refuses a past date.
  if (a.type === 'date') return SOON;
  if (/year|yr|built/i.test(a.k)) return '2015';
  if (/lnum|lic/i.test(a.k)) return 'A1234567';
  return '2000';
}

// Answers what the visible step asks: the first real choice of every list and
// pill group, and a plausible value in every box.
async function fill(p) {
  for (let pass = 0; pass < 4; pass++) {
    let did = 0;
    const names = await p.$$eval('.step.on input[type=radio]', (rs) => [...new Set(rs.map((r) => r.name))]);
    for (const n of names) {
      if (await p.$(`.step.on input[name="${n}"]:checked`)) continue;
      const r = await p.$(`.step.on input[name="${n}"][value="Agree"]`) || await p.$(`.step.on input[name="${n}"]`);
      if (await r.evaluate((e) => (e.closest('label') || e).getClientRects().length > 0)) { await r.evaluate((e) => e.click()); did++; }
    }
    const boxes = '.step.on select, .step.on textarea, .step.on input:not([type=radio]):not([type=checkbox]):not([type=hidden])';
    for (const el of await p.$$(boxes)) {
      if (!await el.isVisible().catch(() => false) || await el.inputValue()) continue;
      const a = await el.evaluate((e) => ({ tag: e.tagName, k: e.dataset.f || e.id || e.name || '', type: e.type,
        skip: e.disabled || e.readOnly || e.name === 'website', opt: [...(e.options || [])].map((o) => o.value).filter(Boolean) }));
      if (a.skip) continue;
      if (a.tag === 'SELECT') {
        if (a.opt.length) { await el.selectOption(a.k === 'st' ? 'TX' : a.opt[0]); did++; }
        continue;
      }
      if (a.type === 'date') await el.fill(guess(a)); else await el.type(guess(a));
      did++;
    }
    if (!did) break;
    await p.waitForTimeout(80);
  }
}
const at = (p) => p.evaluate(() => document.querySelector('.step.on').dataset.step);
const problems = (p) => p.$$eval('.step.on .err, .step.on .bad, .step.on .fe',
  (es) => es.filter((e) => e.offsetParent).map((e) => (e.dataset.f || e.id || '') + ' ' + e.textContent.trim().slice(0, 80)).join(' | '));

async function line(b, base, l, lang, width, db) {
  const tag = `${lang} ${l} ${width}px: `;
  const ctx = await b.newContext({ viewport: { width, height: 850 },
    extraHTTPHeaders: db ? { 'CF-Connecting-IP': '198.51.100.' + (1 + Math.floor(Math.random() * 250)) } : {} });
  const p = await ctx.newPage();
  const errs = [], seen = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(base + (lang === 'es' ? '/es/' : '/') + AD);
  await p.goto(base + (lang === 'es' ? '/es' : '') + '/quote.html');
  await p.click(`input[name=type][value=${l}] ~ .tx`);
  let stuck = '', wide = '';
  for (let n = 0; n < 25; n++) {
    const s = await at(p);
    seen.push(s);
    if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wide += s + ' ';
    if (s !== 'type') await fill(p);
    if (s === 'contact') break;
    // A second try covers a field that only appears once Next was pressed.
    for (let t = 0; t < 3 && await at(p) === s; t++) {
      if (t) await fill(p);
      await p.click('.step.on [data-next]').catch(() => {});
      await p.waitForTimeout(t ? 600 : 180);
    }
    if (await at(p) === s) { stuck = s + ': ' + await problems(p); break; }
  }
  ok(!stuck && seen[seen.length - 1] === 'contact', tag + (stuck ? 'STUCK at ' + stuck : seen.length + ' screens to the contact step'));
  ok(!wide, tag + 'no sideways scroll ' + wide);
  if (!stuck && db) {
    const sent = p.waitForResponse((r) => r.url().endsWith('/api/quote-request'), { timeout: 8000 });
    await p.click('.step.on button[type=submit]');
    const out = await (await sent).json().catch(() => ({}));
    await p.waitForFunction(() => document.querySelector('.step.on').dataset.step === 'done', null, { timeout: 8000 }).catch(() => {});
    ok(await at(p) === 'done' && !!out.id, tag + 'sent, confirmation shown ' + (out.id || JSON.stringify(out)));
    const r = db().find((x) => x.id === out.id) || {};
    ok(r.line === l && r.lang === lang, tag + 'saved with its line and language');
    const o = JSON.parse(r.origin_json || '{}');
    ok(o.utm_campaign === 'prueba_enero' && o.utm_source === 'facebook' && o.channel === 'paid' && !/SECRET/.test(r.origin_json),
      tag + 'the request says which ad it came from');
  }
  ok(!errs.length, tag + 'no script errors ' + errs.join(' '));
  await ctx.close();
}

/* Home and renters with nothing answered: every screen lets the visitor on,
   the last ask shows what is missing, one answer given there is kept, and the
   request goes with the list of what is left for the agent, and with a photo
   of the current policy. The car form, beside it, still asks for its fields. */
async function blank(b, base, l, lang, width, S) {
  const tag = `${lang} ${l} ${width}px, blank: `;
  const ctx = await b.newContext({ viewport: { width, height: 850 },
    extraHTTPHeaders: S ? { 'CF-Connecting-IP': '198.51.100.' + (1 + Math.floor(Math.random() * 250)) } : {} });
  const p = await ctx.newPage(); const errs = [], seen = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(base + (lang === 'es' ? '/es' : '') + '/quote.html');
  await p.click(`input[name=type][value=${l}] ~ .tx`);
  for (let n = 0; n < 25 && await at(p) !== 'contact'; n++) {
    const s = await at(p); seen.push(s);
    if (s === 'disclosure') await p.click('.step.on input[value=Agree] + span');
    if (s === 'missing') {
      ok(await p.$$eval('#missBox .fl', (f) => f.length) >= 5, tag + 'what is missing is asked once more');
      const zip = await p.$('#missBox #zip'); await zip.fill('799');
      await p.click('.step.on [data-next]');
      ok(await at(p) === 'missing' && await p.isVisible('#e-missing'), tag + 'a ZIP that looks wrong is pointed out');
      await zip.fill('79925');
    }
    if (s === 'hreview') {
      ok(await p.$$eval('.rvr.miss', (r) => r.length) >= 5 && /79925/.test(await p.textContent('#hrevBox')), tag + 'the review marks what is missing and keeps what was added');
      await p.click('[data-rev=roof]'); await p.fill('#hRoofYr', '2018'); await p.click('.step.on [data-next]');
      ok(await at(p) === 'hreview' && /2018/.test(await p.textContent('#hrevBox')), tag + 'Edit comes back to the review');
    }
    await p.click('.step.on [data-next]'); await p.waitForTimeout(60);
    if (await at(p) === s) break;
  }
  ok(await at(p) === 'contact', tag + 'reaches the contact step (' + seen.length + ' screens)');
  ok(await p.evaluate(() => document.querySelector('[data-step=address]').contains(document.getElementById('zip'))), tag + 'the fields went back to their own screen');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + 'no sideways scroll');
  if (S) {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    await p.setInputFiles('#docPick label:not(.cam) input', { name: 'my policy.png', mimeType: 'image/png', buffer: png });
    ok(/my policy/.test(await p.textContent('#docPick')), tag + 'the photo of the policy waits for the request');
    for (const [k, v] of [['cfn', 'Ana'], ['cln', 'Prueba'], ['cph', '9155550100'], ['cem', 'test@example.com']]) await p.fill('#' + k, v);
    const sent = p.waitForResponse((r) => r.url().endsWith('/api/quote-request'), { timeout: 8000 });
    await p.click('#submit');
    if (l === 'home') { ok(await at(p) === 'contact' && await p.isVisible('#e-contact'), tag + 'the date of birth is asked for once more'); await p.click('#submit'); }
    const out = await (await sent).json().catch(() => ({}));
    await p.waitForSelector('#docDone .dmsg.ok', { timeout: 8000 }).catch(() => {});
    ok(await at(p) === 'done' && !!out.id && await p.isVisible('#doneNext'), tag + 'sent, with what happens next');
    const db = S.env.DB.raw, r = db.prepare('SELECT * FROM quote_requests').all().find((x) => x.id === out.id) || {};
    const form = JSON.parse(r.form_json || '{}');
    ok(/Street address/.test(form.missingAnswers) && !/ZIP/.test(form.missingAnswers), tag + 'the agent is told what is missing: ' + String(form.missingAnswers).slice(0, 60) + '…');
    const up = db.prepare('SELECT u.id, (SELECT COUNT(*) FROM doc_files f WHERE f.upload_id = u.id) n FROM doc_uploads u WHERE u.note = ?').all('Current policy for quote request ' + out.id);
    ok(up.length === 1 && up[0].n === 1, tag + 'the policy photo arrived with the request number');
    const ag = await (await fetch(base + '/agent/requests/' + out.id + '?k=' + r.view_key)).text();
    ok(ag.includes('Still to ask the customer') && ag.includes(up[0] && up[0].id), tag + 'the agent page shows both');
  }
  ok(!errs.length, tag + 'no script errors ' + errs.join(' '));
  await ctx.close();
}
async function strict(b, base, l) {
  const ctx = await b.newContext(), p = await ctx.newPage();
  await p.goto(base + '/quote.html');
  await p.click(`input[name=type][value=${l}] ~ .tx`); await p.click('.step.on [data-next]');
  await p.click('.step.on input[value=Agree] + span'); await p.click('.step.on [data-next]'); await p.click('.step.on [data-next]');
  ok(await at(p) === 'address' && await p.isVisible('#e-address'), l + ': still asks for its required fields');
  ok(await p.evaluate(() => !document.body.classList.contains('qwide')), l + ': keeps its own layout');
  await ctx.close();
}

(async () => {
  let base = URL_, db = null, S = null;
  if (!base) {
    const { start } = await import('./devserver.mjs');
    S = await start(0);
    base = 'http://localhost:' + S.port;
    db = () => S.env.DB.raw.prepare('SELECT * FROM quote_requests').all();
  }
  const b = await chromium.launch();
  const cases = [];
  for (const l of ['car', 'home', 'moto', 'renters']) for (const [lang, w] of [['en', 1440], ['es', 390]]) cases.push(() => line(b, base, l, lang, w, db));
  for (const [l, lang, w] of [['home', 'es', 390], ['renters', 'en', 1440]]) cases.push(() => blank(b, base, l, lang, w, S));
  for (const l of ['car', 'moto']) cases.push(() => strict(b, base, l));
  // Three at a time: independent visitors, without crowding the machine.
  await Promise.all([0, 1, 2].map(async () => {
    for (let c = cases.shift(); c; c = cases.shift()) {
      await c().catch((e) => ok(false, String(e).split('\n')[0]));
    }
  }));
  await b.close();
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
