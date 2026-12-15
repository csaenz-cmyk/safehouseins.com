#!/usr/bin/env node
/*
assets/sh-track.js in a real browser, against tools/devserver.mjs:

  - a visit is remembered from its first page: landing, referrer host, campaign
    tags, channel — and a form attaches it to the request it sends
  - quote_start fires once per form, quote_submit once per request,
    click_to_call / click_to_text once per press
  - an event carries page, language, city, product — and nothing a visitor typed
  - with no measurement ID (today), and on any host that is not the real site,
    nothing is requested from Google
  - on the real host with an ID, Google Analytics loads and receives the events;
    with Global Privacy Control it does not load at all

  NODE_PATH=/opt/node22/lib/node_modules node tools/trackbrowser.js
*/
const { chromium } = require('playwright');

let failed = 0;
function check(ok, what) { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) failed++; }
const GOOGLE = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/;

(async () => {
  const { start } = await import('./devserver.mjs');
  const S = await start(0, {});
  const BASE = 'http://localhost:' + S.port;
  const db = S.env.DB.raw;
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP www.safehouseins.com 127.0.0.1'] });
  const errors = [];
  const watch = (p, tag, hits) => {
    p.on('pageerror', (e) => errors.push(tag + e.message));
    p.on('request', (r) => { if (GOOGLE.test(r.url())) hits.push(r.url()); });
  };
  const events = (p) => p.evaluate(() => window.shEvents);

  // ---- 1. a Spanish visit from Google with campaign tags, through the request form
  {
    const hits = [];
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, extraHTTPHeaders: { 'CF-Connecting-IP': '203.0.113.90' } });
    const p = await ctx.newPage(); watch(p, 'request: ', hits);
    await p.route(/fonts\.(googleapis|gstatic)\.com|challenges\.cloudflare\.com/, (r) => r.abort());
    await p.goto(BASE + '/es/business-insurance/general-liability/?utm_source=gbp&utm_medium=organic&utm_campaign=perfil&gclid=SECRET-CLICK-VALUE',
      { referer: 'https://www.google.com/search?q=seguro+para+contratistas' });
    const o1 = await p.evaluate(() => window.shOrigin());
    check(o1.landing === '/es/business-insurance/general-liability/' && o1.referrer === 'www.google.com' && o1.utm_source === 'gbp'
      && o1.utm_campaign === 'perfil' && o1.click_id === 'gclid' && o1.channel === 'paid', 'the first page, referrer host, campaign tags and channel are remembered');
    check(!JSON.stringify(o1).includes('SECRET-CLICK-VALUE') && !JSON.stringify(o1).includes('contratistas'), 'neither the ad click value nor the search typed is kept');

    await p.locator('a[href^="tel:"]').first().evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); a.click(); });
    let ev = await events(p);
    check(ev.filter((e) => e.name === 'click_to_call').length === 1, 'a double tap on the call button is one click_to_call');
    check(ev[0].params.page_lang === 'es' && ev[0].params.page_path === '/es/business-insurance/general-liability/', 'the event says which page and language');

    await p.locator('a[href*="request.html?line=gl"]').first().click();
    await p.waitForLoadState('load');
    const o2 = await p.evaluate(() => window.shOrigin());
    check(o2.page === '/es/business-insurance/general-liability/' && o2.landing === o1.landing && o2.utm_source === 'gbp', 'on the form, the origin is the page the button was on, and the visit is the same one');

    await p.fill('#gl-businessName', 'Ruiz Landscaping LLC'); await p.fill('#gl-whatYouDo', 'Landscaping');
    await p.fill('#rq-zip', '79925'); await p.selectOption('#rq-state', 'TX');
    await p.fill('#rq-firstName', 'María'); await p.fill('#rq-lastName', 'Ruiz');
    await p.fill('#rq-phone', '915 555 0101'); await p.fill('#rq-email', 'maria.track@example.com');
    ev = await events(p);
    check(ev.filter((e) => e.name === 'quote_start').length === 1 && ev.find((e) => e.name === 'quote_start').params.product === 'gl'
      && ev.find((e) => e.name === 'quote_start').params.form === 'request', 'eight answers typed, one quote_start, for general liability');
    await p.click('#rqSend');
    await p.waitForSelector('#rqDone:not([hidden])', { timeout: 15000 });
    const id = (await p.textContent('#rqDoneId')).trim();
    ev = await events(p);
    const sub = ev.filter((e) => e.name === 'quote_submit');
    check(sub.length === 1 && sub[0].params.product === 'gl' && sub[0].params.origin_page === '/es/business-insurance/general-liability/'
      && sub[0].params.page_lang === 'es' && sub[0].params.visit_channel === 'paid', 'one quote_submit, with product, language, source page and channel');
    check(await p.evaluate((i) => window.shTrack('quote_submit', { form: 'request', product: 'gl' }, i), id) === false, 'the same request cannot be reported twice');
    const all = JSON.stringify(ev);
    check(!/Ruiz|María|maria\.track|555|79925|Landscaping/.test(all) && !all.includes(id), 'no event carries a name, phone, email, ZIP, answer or request number');
    const row = db.prepare('SELECT * FROM quote_requests WHERE id = ?').get(id) || {};
    const saved = JSON.parse(row.origin_json || '{}');
    check(saved.page === '/es/business-insurance/general-liability/' && saved.landing === saved.page && saved.referrer === 'www.google.com'
      && saved.utm_source === 'gbp' && saved.utm_medium === 'organic' && saved.utm_campaign === 'perfil' && saved.channel === 'paid' && row.lang === 'es',
      'the request is saved with its source page, referrer, UTM tags and language');
    check(hits.length === 0, 'nothing was requested from Google (no measurement ID, not the real host)');
    await ctx.close();
  }

  // ---- 2. the original quote form: start, city and channel
  {
    const hits = [];
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); watch(p, 'quote: ', hits);
    await p.route(/fonts\.(googleapis|gstatic)\.com|challenges\.cloudflare\.com/, (r) => r.abort());
    await p.goto(BASE + '/texas/el-paso/cheap-car-insurance/', { referer: 'https://www.bing.com/' });
    const here = await p.evaluate(() => window.shOrigin());
    check(here.channel === 'organic' && !here.utm_source, 'a visit from a search engine with no tags is organic');
    await p.locator('a[href^="sms:"]').first().evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); }).catch(() => {});
    await p.locator('.hact a.p').first().click();
    await p.waitForLoadState('load'); await p.waitForTimeout(500);
    await p.evaluate(() => { const r = document.querySelector('#qform input[name=type][value=home]'); r.click(); });
    await p.evaluate(() => { const r = document.querySelector('#qform input[name=type][value=car]'); r.click(); });
    const ev = await events(p);
    const st = ev.filter((e) => e.name === 'quote_start');
    check(st.length === 1 && st[0].params.form === 'quote' && st[0].params.origin_page === '/texas/el-paso/cheap-car-insurance/'
      && st[0].params.origin_city === 'el-paso' && st[0].params.origin_state === 'texas' && st[0].params.visit_channel === 'organic',
      'one quote_start on the quote form, with the city and page it came from');
    check((await p.evaluate(() => window.shOrigin())).page === '/texas/el-paso/cheap-car-insurance/', 'the quote form knows its source page');
    check(hits.length === 0, 'nothing was requested from Google');
    await ctx.close();
  }

  // ---- 3. the real host with a measurement ID: Analytics loads; with GPC it does not
  for (const gpc of [false, true]) {
    const hits = [];
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    if (gpc) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
    const p = await ctx.newPage(); watch(p, 'live host: ', hits);
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.route(GOOGLE, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/safehouseins\.com:\d+\//, async (r) => {
      const u = new URL(r.request().url());
      if (u.pathname !== '/texas/') { const f = await fetch(BASE + u.pathname + u.search); return r.fulfill({ status: f.status, contentType: f.headers.get('content-type') || 'text/plain', body: Buffer.from(await f.arrayBuffer()) }); }
      const html = await (await fetch(BASE + '/texas/')).text();   // Node does not know the mapped host
      r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html.replace('data-sh-track', 'data-sh-track data-ga="G-TEST000000"') });
    });
    await p.goto('http://www.safehouseins.com:' + S.port + '/texas/');
    await p.waitForTimeout(400);
    await p.locator('a[href^="tel:"]').first().evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); });
    const dl = await p.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)));
    if (!gpc) {
      check(hits.some((u) => /gtag\/js\?id=G-TEST000000/.test(u)), 'real host + ID: Google Analytics is loaded');
      const cfg = dl.find((a) => a[0] === 'config') || [];
      check(cfg[1] === 'G-TEST000000' && cfg[2].allow_google_signals === false && cfg[2].allow_ad_personalization_signals === false && cfg[2].page_state === 'texas',
        'configured without ad personalisation, with the page\'s language and state');
      check(dl.filter((a) => a[0] === 'event' && a[1] === 'click_to_call').length === 1, 'the call click reaches Analytics once');
    } else {
      check(hits.length === 0 && dl.length === 0, 'Global Privacy Control: Analytics is not loaded and nothing is sent');
      check((await events(p)).length === 1, 'the form origin still works without Analytics');
    }
    await ctx.close();
  }

  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''));
  await b.close(); S.srv.close();
  console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed');
  process.exit(failed ? 1 : 0);
})();
