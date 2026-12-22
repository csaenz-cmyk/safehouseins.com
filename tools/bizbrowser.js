/* The business questionnaire in /quote, in a real browser.

     node tools/devserver.mjs 8765 &
     NODE_PATH=/opt/node22/lib/node_modules node tools/bizbrowser.js [base] [shots-dir]

   For each case it picks the card, ticks the coverages, answers every visible
   question (choosing "No" where it can, so a case tests the screens its
   coverages bring and not every follow-up), checks the screens shown are the
   ones those coverages should bring, reaches the review, fills the contact
   step and sends with X-Quote-Test. Then: conditionals, save and resume after
   a reload, the deep links from the landing pages, both languages, a phone,
   and that nothing the visitor typed reaches Google Analytics.

   The base defaults to the local dev server; a Staging preview works too
   (requests are marked as tests, so no notice and no AMS copy). */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = (process.argv[2] || 'http://localhost:8765').replace(/\/$/, '');
const SHOTS = process.argv[3] || '';
// On a Staging preview each request is real (saved, and announced as [TEST]
// unless the version sets ALLOW_TEST_HEADER), and the hourly limit per
// address applies, so only the cases marked `send` are sent; the others stop
// at the contact step. Locally every case is sent.
const REMOTE = !/^http:\/\/localhost/.test(BASE);
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };

const TEXT = {
  legalName: 'Prueba Test Services LLC', dba: 'Test HVAC', website: 'example.com',
  description: 'We install and repair residential heating and air conditioning systems.',
  naics: '238220', street: '123 Test St', city: 'El Paso', name: 'Ana Prueba', title: 'Owner',
  job: 'HVAC technician', where: 'TX', make: 'Ford', model: 'F-150', vin: '1FTFW1E50NFA00000',
  firstName: 'Ana', lastName: 'Prueba', licNumber: '', profession: 'Consulting',
};
function valueFor(id, kind, q) {
  if (TEXT[id] !== undefined && TEXT[id] !== '') return TEXT[id];
  switch (kind) {
    case 'email': return 'test@example.com';
    case 'phone': return '9155550100';
    case 'zip': return '79925';
    case 'year': return id === 'yearStarted' ? '2015' : id === 'yearBuilt' ? '2005' : '2020';
    case 'int': return String(q.min > 3 ? q.min * 10 : 3);
    case 'pct': return id === 'ownership' ? '100' : '10';
    case 'money': return '50000';
    case 'date': {
      const d = new Date();
      if (q.future) { d.setDate(d.getDate() + 10); return d.toISOString().slice(0, 10); }
      return '1985-04-12';
    }
    case 'textarea': return 'Test answer written by tools/bizbrowser.js for the agent.';
    default: return 'Test';
  }
}

// Answers every visible, unanswered question on the screen.
async function fillScreen(page) {
  const kinds = await page.evaluate(() => {
    const m = {};
    window.SHBIZ_SCHEMA.pages.forEach(p => p.qs.forEach(q => {
      m[q.id] = q; (q.items || []).forEach(i => { m[i.id] = i; });
    }));
    return m;
  });
  // Lists first: an empty required list gets one item.
  for (const add of await page.$$('#bizRoot [data-add]')) {
    const l = await add.getAttribute('data-add');
    const n = await page.$$eval(`#bizRoot [data-list="${l}"] .blk`, b => b.length);
    if (!n && await add.isVisible()) {
      const q = kinds[l];
      if (q && (q.min || 0) > 0 || await page.$eval(`#bizRoot [data-w="${l}"]`, w => !w.hidden && w.offsetParent !== null).catch(() => false)) await add.click();
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    const ws = await page.$$('#bizRoot .bqf[data-w]');
    for (const w of ws) {
      if (!await w.isVisible()) continue;
      const id = await w.getAttribute('data-w');
      if (await w.$('[data-list]')) continue;
      const q = kinds[id] || {};
      const radios = await w.$$('input[type=radio]');
      if (radios.length) {
        if (await w.$('input[type=radio]:checked')) continue;
        let pick = null;
        for (const r of radios) { const v = await r.getAttribute('value'); if (v === 'No') pick = r; }
        await (pick || radios[0]).evaluate(r => r.click());
        continue;
      }
      const boxes = await w.$$('input[type=checkbox]');
      if (boxes.length) {
        if (await w.$('input[type=checkbox]:checked')) continue;
        let pick = null;
        for (const b of boxes) { const v = await b.getAttribute('value'); if (/^None/.test(v)) pick = b; }
        await (pick || boxes[0]).evaluate(b => b.click());
        continue;
      }
      const sel = await w.$('select');
      if (sel) { if (!await sel.inputValue()) await sel.selectOption({ index: 1 }); continue; }
      const inp = await w.$('input,textarea');
      if (inp && !await inp.inputValue()) {
        const v = valueFor(id, q.kind, q);
        if (v) await inp.fill(v);
      }
    }
  }
}

// Continue until the screen is `id` (the plain-facts and USDOT screens are
// optional and answer nothing by themselves here).
async function to(page, id) {
  for (let n = 0; n < 6 && await screenId(page) !== id; n++) await next(page);
  return screenId(page);
}
// The page scrolls smoothly to the top of each screen; a click aimed at a
// point on it can land beside its target, so the choice is made on the input.
const pick = (page, sel) => page.$eval(sel, e => e.click());
async function screenId(page) { return page.$eval('#bizRoot .bq', b => b.getAttribute('data-page')).catch(() => ''); }
async function next(page) {
  const before = await screenId(page);
  await page.click('#bizRoot [data-bq="next"], #bizRoot [data-bq="review"]');
  await page.waitForTimeout(120);
  const after = await screenId(page);
  if (after === before && await page.$eval('[data-step="contact"]', s => !s.classList.contains('on'))) {
    const errs = await page.$$eval('#bizRoot .bad', ws => ws.map(w => w.getAttribute('data-w') + ': ' + (w.querySelector('.fe') || {}).textContent));
    throw new Error('stuck on ' + before + ' — ' + errs.join(' | '));
  }
  return after;
}

async function open(browser, url, opts = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1440, height: 900 } }, opts));
  // Every request this test sends is a test: no notice, no AMS copy.
  // A different address per case keeps the per-address hourly limit out of
  // the way (the dev server takes CF-Connecting-IP from the request).
  // Cloudflare refuses a request that sets CF-Connecting-IP itself, so only locally.
  const ip = '198.51.100.' + (1 + Math.floor(Math.random() * 250));
  await ctx.route('**/api/quote-request', r => r.continue({ headers: Object.assign({}, r.request().headers(),
    REMOTE ? { 'x-quote-test': '1' } : { 'x-quote-test': '1', 'cf-connecting-ip': ip }) }));
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(String(e)));
  page.ga = [];
  page.on('request', r => { if (/google-analytics|googletagmanager/.test(r.url())) page.ga.push(r.url() + ' ' + (r.postData() || '')); });
  await page.goto(BASE + url, { waitUntil: 'load' });
  return { ctx, page };
}

// Runs one case from the card to the confirmation; returns the screens seen.
async function run(browser, c) {
  const { ctx, page } = await open(browser, c.url || '/quote.html', c.ctx);
  if (!c.url) await page.click(`input[name=type][value="${c.type || 'business'}"]`, { force: true });
  await page.click('[data-step="type"] [data-next]');
  await page.waitForSelector('#bizRoot .bq');
  const seen = [await screenId(page)];
  if (c.industry) await page.selectOption('#bq-industry', c.industry);
  if (c.state) await pick(page, `[data-w="state"] input[value="${c.state}"]`);
  await fillScreen(page);
  let at = await next(page);
  seen.push(at);
  if (at === 'facts') { at = await next(page); seen.push(at); }
  if (at === 'coverages') {
    for (const cv of c.cov || []) {
      const box = await page.$(`input[name=bqcov][value="${cv}"]`);
      if (!await box.isChecked()) await box.evaluate(b => b.click());
    }
    if (SHOTS && c.shot) await page.screenshot({ path: path.join(SHOTS, c.shot + '-coverages.png'), fullPage: true });
  }
  for (let n = 0; n < 40 && at !== 'review'; n++) {
    if (c.before && c.before[at]) await c.before[at](page);
    await fillScreen(page);
    at = await next(page);
    seen.push(at);
  }
  if (SHOTS && c.shot) await page.screenshot({ path: path.join(SHOTS, c.shot + '-review.png'), fullPage: true });
  await next(page);
  ok(await page.$eval('[data-step="contact"]', s => s.classList.contains('on')), c.name + ': review → contact');
  if (c.after) await c.after(page);
  if (REMOTE && !c.send) {
    const body = await page.evaluate(() => ({ line: window.SHBiz.line(), lang: document.documentElement.lang.slice(0, 2),
      form: Object.assign({ preferredLanguage: document.documentElement.lang.slice(0, 2) }, window.SHBiz.payload()) }));
    ok(!page.errors.length, c.name + ': no script errors ' + page.errors.join(' '));
    await ctx.close();
    return { seen, body, id: null };
  }
  await page.fill('#cfn', 'Ana'); await page.fill('#cln', 'Prueba');
  await page.fill('#cph', '9155550100'); await page.fill('#cem', 'test@example.com');
  const sent = page.waitForResponse(r => r.url().endsWith('/api/quote-request'));
  await page.click('#submit');
  const res = await sent;
  const body = JSON.parse(res.request().postData());
  const out = await res.json().catch(() => ({}));
  ok(res.status() === 200 && out.id, c.name + ': sent, ' + res.status() + ' ' + (out.id || JSON.stringify(out)));
  await page.waitForSelector('[data-step="done"].on', { timeout: 5000 }).catch(() => {});
  ok(await page.$eval('[data-step="done"]', s => s.classList.contains('on')), c.name + ': confirmation shown');
  ok(!page.errors.length, c.name + ': no script errors ' + page.errors.join(' '));
  await page.waitForTimeout(400);   // longer than the 250 ms a save waits: one left pending would show
  ok(await page.evaluate(() => !localStorage.getItem('shq-biz-v1')), c.name + ': saved copy cleared after sending');
  if (SHOTS && c.shot) await page.screenshot({ path: path.join(SHOTS, c.shot + '-done.png'), fullPage: true });
  await ctx.close();
  return { seen, body, id: out.id };
}

const has = (seen, s) => seen.indexOf(s) > -1;

// Other checks (tools/trackbrowser.js) walk the questionnaire with these.
// Answers the whole questionnaire from wherever it is to the contact step.
async function walk(page, cov, state = 'TX') {
  await page.waitForSelector('#bizRoot .bq');
  if (await page.$(`[data-w="state"] input[value="${state}"]`)) await pick(page, `[data-w="state"] input[value="${state}"]`);
  await fillScreen(page);
  let at = await to(page, 'coverages');
  for (const cv of cov || []) {
    const box = await page.$(`input[name=bqcov][value="${cv}"]`);
    if (box && !await box.isChecked()) await box.evaluate(b => b.click());
  }
  for (let n = 0; n < 40 && at !== 'review'; n++) { await fillScreen(page); at = await next(page); }
  await next(page);
}
const ONLY = process.env.ONLY || '';   // run the jobs whose code mentions this
const [PART, PARTS] = (process.env.SHARD || '1/1').split('/').map(Number);   // SHARD=1/2: every other job
module.exports = { fillScreen, next, screenId, walk };
if (require.main === module) (async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  try {
    const jobs = [];
    // ---- each coverage alone -------------------------------------------
    const SCREEN = { gl: ['gl'], bop: ['gl', 'space', 'values'], wc: ['wc'], pl: ['pl'], property: ['space', 'values'],
      cyber: ['cyber'], umbrella: ['gl', 'umbrella'], equipment: ['equipment'], epli: ['epli'] };
    const ALL = ['gl', 'wc', 'pl', 'property', 'cyber', 'umbrella', 'equipment', 'epli', 'autoUse', 'vehicles', 'drivers', 'space', 'values'];
    for (const cv of Object.keys(SCREEN)) jobs.push(async () => {
      const r = await run(browser, { name: cv + ' alone', cov: [cv], state: 'TX', shot: cv === 'bop' ? 'bop-en' : '' });
      const want = SCREEN[cv];
      ok(want.every(s => has(r.seen, s)), `${cv}: brings ${want.join(', ')}`);
      const extra = ALL.filter(s => want.indexOf(s) < 0 && has(r.seen, s));
      ok(!extra.length, `${cv}: brings nothing else (${extra.join(', ') || 'none'})`);
      ok(r.body.line === 'business' && JSON.stringify(r.body.form.coverageCodes) === JSON.stringify([cv]), `${cv}: line business, coverageCodes [${cv}]`);
      ok(!('drivers' in r.body.form) && !('vehicles' in r.body.form) && !('coverages' in r.body.form), `${cv}: no car-quote keys in the payload`);
    });
    // BOP asks the liability questions once, not twice.
    // ---- combinations ----------------------------------------------------
    const lab = (page, id) => page.$eval(`[data-w="${id}"] [data-lab]`, e => e.textContent);
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'gl+wc+property (NM)', cov: ['gl', 'wc', 'property'], state: 'NM', industry: 'Construction or contracting', shot: 'combo-en', send: true,
        before: { location: async page => {
          ok(!await page.isVisible('[data-w="mailStreet"]'), 'mailing address hidden until asked');
          await pick(page, '[data-w="mailingSame"] input[value="No"]');
          ok(await page.isVisible('[data-w="mailStreet"]'), 'mailing address asked when it differs');
        }, operations: async page => {
          ok(await page.isVisible('[data-w="trade"]') && !await page.isVisible('[data-w="cooking"]'), 'contractor: trade asked, restaurant questions not');
        } } });
      ok(['gl', 'wc', 'space', 'values'].every(s => has(r.seen, s)) && !has(r.seen, 'pl'), 'gl+wc+property: its screens, no PL');
      ok(r.body.form.wc && 'wcNmCid' in r.body.form.wc && !('wcTx' in r.body.form.wc), 'NM asks the CID question, not the Texas one');
      ok(r.body.form.operations && 'trade' in r.body.form.operations, 'contractor: trade question asked');
      ok(Array.isArray(r.body.form.wcClasses) && r.body.form.wcClasses.length === 1, 'wc: employee classes sent as a list');
    });
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'pl+cyber+epli', cov: ['pl', 'cyber', 'epli'], state: 'TX' });
      ok(['pl', 'cyber', 'epli'].every(s => has(r.seen, s)) && !has(r.seen, 'gl') && !has(r.seen, 'wc'), 'pl+cyber+epli: its screens only');
    });
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'all ten', cov: ['gl', 'bop', 'wc', 'pl', 'property', 'auto', 'cyber', 'umbrella', 'equipment', 'epli'], state: 'TX' });
      ok(r.body.form.coverageCodes.length === 10 && r.body.line === 'business', 'all ten: one request, line business');
      ok(r.seen.filter(s => s === 'gl').length === 1, 'all ten: liability screen once');
    });

    // ---- owner walkthrough proposals A–D (docs/business-quote-research.md 0c)
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'gl+property: name, products, construction', cov: ['gl', 'property'], state: 'TX', before: {
        business: async page => {
          await page.selectOption('#bq-entity', 'Sole proprietor');
          ok(/own name/.test(await lab(page, 'legalName')), 'A: sole proprietor sees "or your own name"');
          await page.selectOption('#bq-entity', 'Corporation');
          ok(/^Legal name/.test(await lab(page, 'legalName')), 'A: corporation sees "Legal name of the business"');
        },
        gl: async page => {
          ok(!await page.isVisible('[data-w="resellOnly"]'), 'C: resale questions hidden until products = Yes');
          await pick(page, '[data-w="products"] input[value="Yes"]');
          ok(await page.isVisible('[data-w="resellOnly"]') && await page.isVisible('[data-w="ownBrand"]'), 'C: products = Yes asks resale and own brand');
        },
        space: async page => {
          ok(!await page.isVisible('[data-w="construction"]') && !await page.isVisible('[data-w="roofWood"]'), 'B: class not asked; roof question waits for the walls');
          await pick(page, '[data-w="wallsWood"] input[value="Yes"]');
          ok(!await page.isVisible('[data-w="roofWood"]'), 'B: wood walls end the chain');
          await pick(page, '[data-w="wallsWood"] input[value="No"]');
          ok(await page.isVisible('[data-w="roofWood"]'), 'B: not wood → asks about the roof');
          await pick(page, '[data-w="roofWood"] input[value="No"]');
          await pick(page, '[data-w="masonryWalls"] input[value="Yes"]');
          ok(await page.isVisible('[data-w="concrete"]'), 'B: masonry → asks about concrete');
          await pick(page, '[data-w="roofWood"] input[value="Yes"]');
          ok(!await page.isVisible('[data-w="masonryWalls"]') && !await page.isVisible('[data-w="concrete"]'), 'B: wood roof hides the rest of the chain');
        },
      } });
      ok(r.body.form.gl && r.body.form.gl.resellOnly === 'No' && r.body.form.gl.ownBrand === 'No', 'C: resale answers sent');
      const pr = r.body.form.property || {};
      ok(pr.construction === 'Joisted masonry (brick or block walls, wood roof)', 'B: class worked out for the agent: ' + pr.construction);
      ok(!('masonryWalls' in pr) && !('concrete' in pr), 'B: hidden answers in the chain are not sent');
      ok(r.body.form.business.entity === 'Corporation', 'A: entity sent');
    });
    jobs.push(async () => {
      {
        const { ctx, page } = await open(browser, '/es/quote.html');
        await page.click('input[name=type][value="business"]', { force: true });
        await page.click('[data-step="type"] [data-next]');
        await page.waitForSelector('#bizRoot .bq');
        const opts = await page.evaluate(() => window.SHBIZ_SCHEMA.options.hazards.length);
        const sp = await page.$$eval('#bizRoot [data-w="industry"] option', o => o.length);
        await fillScreen(page); await to(page, 'coverages');
      const btns = await page.$$('#bizRoot .bqinfo');
      ok(btns.length === 10, 'examples: a button on each of the ten coverages (' + btns.length + ')');
      const wc = page.locator('[aria-controls="bqx-wc"]');
      ok(!await page.isVisible('#bqx-wc'), 'examples: closed to begin with');
      await wc.click();
      ok(await page.isVisible('#bqx-wc') && await wc.getAttribute('aria-expanded') === 'true', 'examples: opens');
      ok(await page.$$eval('input[name=bqcov]:checked', b => b.length) === 0, 'examples: opening them ticks nothing');
      await page.locator('.bqcl:has(input[value="wc"])').click();
      ok(await page.isChecked('input[value="wc"]') && await page.isVisible('#bqx-wc'), 'examples: choosing the coverage leaves them open');
      await wc.click();
      ok(!await page.isVisible('#bqx-wc') && await page.isChecked('input[value="wc"]'), 'examples: closing them keeps the choice');
      ok(opts === 21 && sp > 1, 'D: 21 activity choices in the Spanish form (' + opts + ')');
        await ctx.close();
      }
    });

    // ---- commercial vehicle and trucking --------------------------------
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'commercial vehicle', type: 'commercial', state: 'TX', shot: 'commercial-en' });
      ok(r.body.line === 'commercial' && has(r.seen, 'vehicles') && has(r.seen, 'drivers'), 'commercial: line commercial, vehicles and drivers asked');
      ok(Array.isArray(r.body.form.commercialVehicles) && Array.isArray(r.body.form.commercialDrivers), 'commercial: lists named commercialVehicles / commercialDrivers');
    });
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'trucking deep link', url: '/quote.html?type=commercial&cov=trucking', state: 'TX' });
      ok(has(r.seen, 'trucking') && r.body.line === 'commercial', 'cov=trucking: for-hire screen asked, line commercial');
    });
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'commercial + gl', type: 'commercial', cov: ['gl'], state: 'TX' });
      ok(r.body.line === 'business', 'commercial vehicle plus another coverage: line business');
    });

    // ---- deep links from the landing pages ------------------------------
    jobs.push(async () => {
      for (const [u, cv] of [['/quote.html?type=business&cov=wc', 'wc'], ['/es/quote.html?type=business&cov=bop', 'bop']]) {
        const { ctx, page } = await open(browser, u);
        await page.click('[data-step="type"] [data-next]');
        await page.waitForSelector('#bizRoot .bq');
        await fillScreen(page); await to(page, 'coverages');
        ok(await page.$eval(`input[name=bqcov][value="${cv}"]`, b => b.checked), `${u}: ${cv} ticked`);
        await ctx.close();
      }
    });

    // ---- conditionals ------------------------------------------------------
    jobs.push(async () => {
      {
        const { ctx, page } = await open(browser, '/quote.html?type=business&cov=gl');
        await page.click('[data-step="type"] [data-next]');
        await page.waitForSelector('#bizRoot .bq');
        await pick(page, '[data-w="state"] input[value="TX"]');
        await fillScreen(page); await to(page, 'business');
        const yr = String(new Date().getFullYear());
        // Years of experience: asked always, required only of a business under 3.
        const optMark = () => page.$eval('[data-opt="experience"]', e => e.textContent.trim());
        await page.fill('#bq-yearStarted', yr);
        ok(await optMark() === '', 'experience required for a business under 3 years old');
        await page.fill('#bq-yearStarted', '2001');
        ok(await optMark() !== '', 'and optional for an older one');
        await page.fill('#bq-yearStarted', '12');
        await page.click('[data-bq="next"]');
        ok(await screenId(page) === 'business' && await page.$$eval('#bizRoot .bad', b => b.length) === 1, 'a value that looks wrong is pointed out, blanks are not');
        await page.click('[data-bq="next"]');
        ok(await screenId(page) === 'owners', 'and a second Continue goes on with it');
        await ctx.close();
      }
    });

    // ---- nothing answered: asked once more, then sent all the same --------
    jobs.push(async () => {
      const { ctx, page } = await open(browser, '/quote.html?type=business');
      await page.click('[data-step="type"] [data-next]');
      await page.waitForSelector('#bizRoot .bq');
      const seen = [];
      for (let n = 0; n < 20 && seen[seen.length - 1] !== 'missing'; n++) seen.push(await next(page));
      ok(has(seen, 'missing'), 'blank form: walks to the last ask without stopping (' + seen.length + ' screens)');
      ok(await page.$$eval('#bizRoot .bqgrp', g => g.length) >= 5, 'blank form: what is missing, by section');
      await page.click('.bqgrp:has(#bq-legalName) summary');
      await page.fill('#bq-legalName', 'Blank Test LLC');
      ok(await next(page) === 'review' && await page.$$eval('#bizRoot .bqsec.miss', g => g.length) >= 5, 'blank form: the review marks what is still missing');
      ok(/Blank Test LLC/.test(await page.$eval('#bizRoot .bqrev', e => e.textContent)), 'blank form: what was just added is there');
      await page.click('#bizRoot .bqadd'); await page.waitForTimeout(120);
      ok(await screenId(page) !== 'review', 'review: Add opens that section');
      await page.click('#bizRoot [data-bq="review"]'); await page.waitForTimeout(120);
      ok(await screenId(page) === 'review', 'and saving comes back to the review');
      await next(page);
      if (!REMOTE) {
        await page.fill('#cfn', 'Ana'); await page.fill('#cln', 'Prueba'); await page.fill('#cph', '9155550100'); await page.fill('#cem', 'test@example.com');
        const sent = page.waitForResponse(r => r.url().endsWith('/api/quote-request'));
        await page.click('#submit');
        const res = await sent, form = JSON.parse(res.request().postData()).form;
        ok(res.status() === 200, 'blank form: accepted by the server');
        ok(form.coverageCodes.join() === 'advice', 'blank form: no coverage ticked goes as "help me choose"');
        ok(/(^|;)yearStarted(;|$)/.test(form.missingAnswers) && !/legalName/.test(form.missingAnswers), 'blank form: the agent gets the list of what is missing');
      }
      ok(!page.errors.length, 'blank form: no script errors ' + page.errors.join(' '));
      await ctx.close();
    });

    // ---- plain facts suggest coverages; the USDOT look-up ----------------
    jobs.push(async () => {
      const { ctx, page } = await open(browser, '/es/quote.html?type=business');
      const REC = { usdot: '300571', legalName: 'EXAMPLE FREIGHT INC', dba: '', active: true, street: '1 TEST ST', city: 'EL PASO', state: 'TX', zip: '79925', trucks: '4', drivers: '5', mc: '203504' };
      await ctx.route('**/api/usdot?n=*', r => r.fulfill({ json: /300571/.test(r.request().url()) ? { found: true, company: REC } : { found: false } }));
      await page.click('[data-step="type"] [data-next]');
      await page.waitForSelector('#bizRoot .bq');
      await pick(page, '[data-w="state"] input[value="TX"]');
      await next(page);
      for (const f of ['We have employees', 'We use vehicles for work']) await page.click(`.bqfacts label:has(input[value="${f}"])`);
      ok(/Compensación/.test(await page.textContent('#bqtip')) && /Vehículos/.test(await page.textContent('#bqtip')), 'facts: name the coverages to review');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'facts-es.png'), fullPage: true });
      await next(page);
      ok(await page.$$eval('input[name=bqcov]:checked', b => b.length) === 0, 'facts: suggest, never tick by themselves');
      const sug = () => page.textContent('[data-bq="addsug"]');
      const all = await sug(); await page.click('.bqcov label:has(input[value=wc])'); const one = await sug(); await page.click('.bqcov label:has(input[value=wc])');
      ok(/estas 2/.test(all) && /la que falta/.test(one) && await sug() === all, 'facts: the button counts only what is not ticked yet: ' + all + ' / ' + one);
      await page.click('[data-bq="addsug"]');
      ok((await page.$$eval('input[name=bqcov]:checked', b => b.map(x => x.value))).sort().join() === 'auto,wc', 'facts: one tap adds the suggested ones');
      await next(page);
      ok(await screenId(page) === 'dot', 'vehicles: the USDOT screen');
      await page.fill('#bq-usdot', '99'); await page.click('[data-bq="dotgo"]');
      await page.waitForSelector('.bqdotmsg:not(:has(.dot))');
      ok(!await page.$('[data-bq="dotyes"]'), 'USDOT: an unknown number says so');
      await page.fill('#bq-usdot', '300571'); await page.click('[data-bq="dotgo"]');
      await page.waitForSelector('[data-bq="dotyes"]');
      ok(await page.evaluate(() => !window.SHBiz.payload().business.legalName), 'USDOT: nothing is filled before it is confirmed');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'dot-es.png'), fullPage: true });
      await page.click('[data-bq="dotyes"]');
      await next(page);
      ok(await page.inputValue('#bq-legalName') === 'EXAMPLE FREIGHT INC', 'USDOT: confirmed, the name is filled in');
      const pay = await page.evaluate(() => window.SHBiz.payload());
      ok(pay.location.zip === '79925' && /300571 - Active/.test(pay.auto.dotRecord), 'USDOT: address filled and the record noted for the agent');
      ok(pay.business.facts === 'We have employees; We use vehicles for work', 'facts: sent in English');
      await ctx.close();
    });

    // ---- save and resume ---------------------------------------------------
    jobs.push(async () => {
      {
        const { ctx, page } = await open(browser, '/quote.html?type=business&cov=gl');
        await page.click('[data-step="type"] [data-next]');
        await page.waitForSelector('#bizRoot .bq');
        await pick(page, '[data-w="state"] input[value="TX"]');
        await fillScreen(page); await to(page, 'business');
        await page.fill('#bq-legalName', 'Resume Test LLC');
        await page.waitForTimeout(400);
        await page.goto(BASE + '/quote.html', { waitUntil: 'load' });
        ok(await page.isVisible('#bizResume'), 'after a reload: the resume offer shows on the first screen');
        await page.click('#bizResumeBtn');
        await page.waitForSelector('#bizRoot .bq');
        ok(await screenId(page) === 'business' && await page.inputValue('#bq-legalName') === 'Resume Test LLC', 'resume: back on the same screen with the answer');
        ok(await page.evaluate(() => !/sms|consent/i.test(localStorage.getItem('shq-biz-v1'))), 'the saved copy holds no consent');
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'resume-en.png'), fullPage: true });
        // Back from the first questionnaire screen returns to the card choice.
        for (let n = 0; n < 6 && await page.$eval('[data-step="biz"]', s => s.classList.contains('on')); n++) await page.click('#back');
        ok(await page.$eval('[data-step="type"]', s => s.classList.contains('on')), 'Back walks out to the card choice');
        await ctx.close();
      }
    });

    // ---- Spanish and a phone ----------------------------------------------
    jobs.push(async () => {
      let r;
      r = await run(browser, { name: 'Spanish, phone, gl+wc', url: '/es/quote.html?type=business', cov: ['gl', 'wc'], state: 'TX',
        ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, shot: 'es-phone', send: true,
        after: async page => { ok(await page.evaluate(() => document.documentElement.scrollWidth <= 391), 'phone: no sideways scroll'); } });
      ok(r.body.lang === 'es' && r.body.form.preferredLanguage === 'es', 'Spanish: preferredLanguage es');
      ok(r.body.form.wc && /^(Yes|No|Not sure)$/.test(r.body.form.wc.wcSeasonal || 'No'), 'Spanish: answers sent in English');
    });

    // ---- the car quote is untouched -----------------------------------------
    jobs.push(async () => {
      {
        const { ctx, page } = await open(browser, '/quote.html?type=car');
        await page.click('[data-step="type"] [data-next]');
        ok(await page.$eval('[data-step="disclosure"]', s => s.classList.contains('on')), 'car: still opens on the disclosure');
        ok(await page.evaluate(() => !window.SHBiz), 'car: the business questions are not downloaded');
        await ctx.close();
      }
    });

    if (ONLY) jobs.splice(0, jobs.length, ...jobs.filter(j => String(j).includes(ONLY)));
    jobs.splice(0, jobs.length, ...jobs.filter((j, i) => i % PARTS === PART - 1));
    // Three visitors at a time: the cases do not depend on each other, and one
    // that breaks does not stop the rest.
    await Promise.all([0, 1, 2].map(async () => {
      for (let j = jobs.shift(); j; j = jobs.shift()) await j().catch(e => ok(false, String(e.message).split('\n')[0]));
    }));
  } catch (e) {
    console.log('  FAIL ' + e.message); fails++;
  }
  await browser.close();
  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
