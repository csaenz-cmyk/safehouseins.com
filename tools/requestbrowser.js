#!/usr/bin/env node
/*
The quote request form (/request, /es/request) in a real browser, end to end,
against tools/devserver.mjs (every Function run for real, a fake database and
a mail provider that records instead of sending):

  - the form asks nothing until a line is chosen, and ?line= chooses it
  - each of the eight lines shows its own questions and no other line's
  - there is no Send button before a line is chosen; then Send refuses an
    empty form and says which answers are missing
  - a request is saved once with its line, language and answers, the option
    values in English in both languages; the agency notice carries no answer
  - the page never shows a price or says a quote is instant, before or after
  - a landing page's "Request a quote" button opens the form on its line
  - at 390 and 1440 px, English and Spanish, with no sideways scroll and no
    script errors

  NODE_PATH=/opt/node22/lib/node_modules node tools/requestbrowser.js [screenshot-dir]
*/
const path = require('path');
const { chromium } = require('playwright');

let failed = 0;
function check(ok, what) { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) failed++; }
const SHOTS = process.argv[2] || '';

// One valid answer per question of each line: [field, value, 'fill'|'select'].
const ANSWERS = {
  mexico: [['startDate', '2027-03-01', 'fill'], ['endDate', '2027-03-05', 'fill'], ['vehicle', '2019 Toyota Corolla', 'fill'], ['destination', 'Juarez or the border zone', 'select']],
  mobilehome: [['homeYear', '2008', 'fill'], ['sits', 'In a park', 'select'], ['financed', 'Paid off', 'select']],
};
const LINES = Object.keys(ANSWERS);
// Where a landing page's button has to land.
const LANDINGS = { '/mobile-home-insurance/': 'mobilehome', '/texas/el-paso/mexico-auto-insurance/': 'mexico' };
// Lines that moved to the business questionnaire on /quote (tools/bizquote_data.py):
// an old ?line= link and the landing pages' buttons go there instead.
const MOVED = { gl: 'type=business&cov=gl', bop: 'type=business&cov=bop', wc: 'type=business&cov=wc',
  pl: 'type=business&cov=pl', property: 'type=business&cov=property', trucking: 'type=commercial&cov=trucking' };
const BIZ_LANDINGS = { '/business-insurance/general-liability/': 'type=business&cov=gl', '/business-insurance/': 'type=business',
  '/business-insurance/trucking-insurance/': 'type=commercial&cov=trucking' };
const PRICE = /\$\s?\d|instant quote|cotizaci[oó]n instant[aá]nea|quote in (seconds|minutes)|al instante/i;

(async () => {
  const { start } = await import('./devserver.mjs');
  const S = await start(0, {});
  const BASE = 'http://localhost:' + S.port;
  const db = S.env.DB.raw;
  const b = await chromium.launch();
  const errors = [];
  let ip = 60;
  const count = () => db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='quote_requests'").get().n
    ? db.prepare('SELECT COUNT(*) AS n FROM quote_requests').get().n : 0;

  for (const [lang, width] of [['en', 390], ['es', 390], ['en', 1440], ['es', 1440]]) {
    const tag = lang + ' ' + width + 'px: ';
    const pre = lang === 'es' ? '/es' : '';
    const ctx = await b.newContext({ viewport: { width, height: width > 500 ? 900 : 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(tag + e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|Failed to load resource/.test(m.text())) errors.push(tag + m.text()); });
    await p.route(/fonts\.(googleapis|gstatic)\.com|challenges\.cloudflare\.com/, (r) => r.abort());
    const wide = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

    await p.goto(BASE + pre + '/request.html');
    check(await p.isHidden('#rqRest') && (await p.locator('.rq-line:not([hidden])').count()) === 0, tag + 'nothing is asked before a line is chosen');
    check((await p.$$eval('#rqLine option', (o) => o.map((x) => x.value).filter(Boolean))).join() === LINES.join(), tag + 'exactly the two lines left, in order');
    check(!PRICE.test(await p.innerText('main')), tag + 'no price and no instant quote on the page');
    check(/noindex/.test(await p.getAttribute('meta[name=robots]', 'content') || ''), tag + 'the form is noindex');
    check(!(await wide()), tag + 'no sideways scroll');
    check(await p.isHidden('#rqSend'), tag + 'no Send button until a line is chosen');
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'request-' + lang + '-' + width + '-empty.png'), fullPage: true });

    for (const line of LINES) {
      // Each request comes from its own address, as each visitor's does.
      await ctx.setExtraHTTPHeaders({ 'CF-Connecting-IP': '203.0.113.' + (ip++) });
      await p.goto(BASE + pre + '/request.html?line=' + line);
      const t = tag + line + ': ';
      const open = await p.$$eval('.rq-line:not([hidden])', (g) => g.map((x) => x.getAttribute('data-line')));
      check((await p.inputValue('#rqLine')) === line && open.join() === line, t + '?line= chooses it and only its questions show');
      const before = count(), mails = S.mail.sent.length;
      await p.click('#rqSend');
      check((await p.locator('.q.bad').count()) >= 5 && count() === before, t + 'an empty request is refused, with the missing answers marked');
      for (const [f, v, how] of ANSWERS[line]) {
        if (how === 'select') await p.selectOption('#' + line + '-' + f, v); else await p.fill('#' + line + '-' + f, v);
      }
      await p.fill('#rq-zip', '79925'); await p.selectOption('#rq-state', 'TX');
      await p.fill('#rq-firstName', lang === 'es' ? 'María' : 'Ana'); await p.fill('#rq-lastName', 'Ruiz');
      await p.fill('#rq-phone', '915 555 0101'); await p.fill('#rq-email', 'bad@');
      await p.click('#rqSend');
      { const bad = await p.$$eval('.q.bad', (l) => l.map((x) => (x.querySelector('input,select') || {}).id)); check(bad.join() === 'rq-email' && count() === before, t + 'a bad email is caught on its own' + (bad.join() === 'rq-email' ? '' : ' [' + bad.join() + '] ' + count() + '/' + before)); }
      await p.fill('#rq-email', line + lang + width + '@example.com');
      await p.fill('#rq-notes', 'Call after 5');
      if (SHOTS && line === 'mobilehome') await p.screenshot({ path: path.join(SHOTS, 'request-' + lang + '-' + width + '-mobilehome.png'), fullPage: true });
      await p.click('#rqSend');
      await p.waitForSelector('#rqDone:not([hidden])', { timeout: 15000 }).catch(() => {});
      const id = (await p.textContent('#rqDoneId')).trim();
      const row = db.prepare('SELECT * FROM quote_requests WHERE id = ?').get(id) || {};
      let form = {}; try { form = JSON.parse(row.form || row.form_json || '{}'); } catch (e) {}
      const req = form.request || {};
      check(!!id && count() === before + 1 && row.line === line && row.lang === lang, t + 'saved once, as ' + line + ' in ' + lang);
      check(ANSWERS[line].every(([f, v]) => req[f] === v) && req.zip === '79925' && req.state === 'TX', t + 'the answers are saved, option values in English');
      check(form.preferredLanguage === lang && form.source === 'request-form', t + 'the language and the form it came from are recorded');
      const sent = S.mail.sent.slice(mails).map((m) => JSON.stringify(m)).join('\n');
      check(sent.includes(id) && !/79925|555 0101|5550101|Call after 5/.test(sent), t + 'the notice names the request and carries no answer');
      const done = await p.innerText('#rqDone');
      check(await p.isHidden('#rqForm') && !PRICE.test(done), t + 'the confirmation shows the number and no price');
      await p.waitForTimeout(700);
      check(await p.evaluate(() => { const r = document.getElementById('rqDoneH').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), t + 'the confirmation is on screen, not scrolled past');
      if (SHOTS && line === 'mobilehome') await p.screenshot({ path: path.join(SHOTS, 'request-' + lang + '-' + width + '-done.png') });
      check(!(await wide()), t + 'no sideways scroll');
    }

    for (const [page, line] of Object.entries(LANDINGS)) {
      await p.goto(BASE + pre + page);
      await p.locator('a[href*="request.html?line=' + line + '"]').first().click();
      await p.waitForLoadState('domcontentloaded');
      check(new URL(p.url()).pathname.replace(/\.html$/, '') === pre + '/request' && (await p.inputValue('#rqLine')) === line, tag + page + ' opens the form on ' + line);
    }
    for (const [line, q] of Object.entries(MOVED)) {
      await p.goto(BASE + pre + '/request.html?line=' + line);
      await p.waitForURL(/quote/, { timeout: 5000 }).catch(() => {});
      const u = new URL(p.url());
      check(u.pathname.replace(/\.html$/, '') === pre + '/quote' && u.search === '?' + q, tag + 'an old ?line=' + line + ' link opens /quote?' + q);
    }
    for (const [page, q] of Object.entries(BIZ_LANDINGS)) {
      const r = await p.goto(BASE + pre + page);
      if (!r || r.status() !== 200) { check(false, tag + page + ' exists'); continue; }
      const n = await p.locator('a[href$="quote.html?' + q + '"]').count();
      check(n > 0 && (await p.locator('a[href*="request.html"]').count()) === 0, tag + page + ' links to /quote?' + q + ', not to /request');
    }
    await ctx.close();
  }
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await b.close(); S.srv.close();
  console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed');
  process.exit(failed ? 1 : 0);
})();
