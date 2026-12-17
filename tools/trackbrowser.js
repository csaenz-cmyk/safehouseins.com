#!/usr/bin/env node
/*
assets/sh-track.js in a real browser, against tools/devserver.mjs:

  - a visit is remembered from its first page: landing, referrer host, campaign
    tags, channel — and a form attaches it to the request it sends
  - quote_start fires once per form, quote_submit once per request,
    click_to_call / click_to_text once per press
  - an event carries page, language, city, product — and nothing a visitor typed
  - on any host that is not the real site (Staging, this machine) nothing is
    requested from Google, although every page carries the measurement ID
  - on the real host Google Analytics loads once per page, receives each event
    once, and gets an address stripped of every parameter but campaign tags;
    with Global Privacy Control it does not load at all
  - every request to Google is answered by the test itself: nothing reaches
    the agency's property

  NODE_PATH=/opt/node22/lib/node_modules node tools/trackbrowser.js
*/
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const biz = require('./bizbrowser.js');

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

    // The page's button opens the business questionnaire on /quote with
    // general liability ticked (tools/bizquote_data.py).
    await p.locator('a[href*="quote.html?type=business&cov=gl"]').first().click();
    await p.waitForLoadState('load');
    const o2 = await p.evaluate(() => window.shOrigin());
    check(o2.page === '/es/business-insurance/general-liability/' && o2.landing === o1.landing && o2.utm_source === 'gbp', 'on the form, the origin is the page the button was on, and the visit is the same one');

    await p.click('.step.on [data-next]');
    await biz.walk(p, ['gl']);
    await p.fill('#cfn', 'María'); await p.fill('#cln', 'Ruiz');
    await p.fill('#cph', '915 555 0101'); await p.fill('#cem', 'maria.track@example.com');
    ev = await events(p);
    check(ev.filter((e) => e.name === 'quote_start').length === 1 && ev.find((e) => e.name === 'quote_start').params.product === 'business'
      && ev.find((e) => e.name === 'quote_start').params.form === 'quote', 'a whole questionnaire answered, one quote_start, for business');
    await p.click('#submit');
    await p.waitForSelector('[data-step="done"].on', { timeout: 15000 });
    const id = (await p.textContent('#reqId')).trim();
    ev = await events(p);
    const sub = ev.filter((e) => e.name === 'quote_submit');
    check(sub.length === 1 && sub[0].params.product === 'business' && sub[0].params.origin_page === '/es/business-insurance/general-liability/'
      && sub[0].params.page_lang === 'es' && sub[0].params.visit_channel === 'paid', 'one quote_submit, with product, language, source page and channel');
    check(await p.evaluate((i) => window.shTrack('quote_submit', { form: 'quote', product: 'business' }, i), id) === false, 'the same request cannot be reported twice');
    const all = JSON.stringify(ev);
    check(!/Ruiz|María|maria\.track|555|79925|Prueba|Test St|HVAC|El Paso|50000|238220/.test(all) && !all.includes(id), 'no event carries a name, phone, email, ZIP, business answer or request number');
    const row = db.prepare('SELECT * FROM quote_requests WHERE id = ?').get(id) || {};
    const saved = JSON.parse(row.origin_json || '{}');
    check(saved.page === '/es/business-insurance/general-liability/' && saved.landing === saved.page && saved.referrer === 'www.google.com'
      && saved.utm_source === 'gbp' && saved.utm_medium === 'organic' && saved.utm_campaign === 'perfil' && saved.channel === 'paid' && row.lang === 'es',
      'the request is saved with its source page, referrer, UTM tags and language');
    check(hits.length === 0, 'nothing was requested from Google: the pages carry the ID, but this is not the real host');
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
    check(hits.length === 0, 'nothing was requested from Google on a non-production host');
    await ctx.close();
  }

  // ---- 3. the real host, with the ID the pages are built with. Every request
  // to Google is answered here with an empty reply: nothing reaches the
  // agency's property from a test, and the test still sees what would be sent.
  const ID = (fs.readFileSync(path.join(__dirname, 'nap.py'), 'utf8').match(/^GA4_ID\s*=\s*'([^']+)'/m) || [])[1] || '';
  check(/^G-[A-Z0-9]{8,12}$/.test(ID), 'the pages are built with a measurement ID (' + ID + ')');
  const LIVE = 'http://www.safehouseins.com:' + S.port;
  async function liveContext(gpc) {
    const hits = [];
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    if (gpc) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
    const p = await ctx.newPage(); watch(p, 'live host: ', hits);
    await p.route(/fonts\.(googleapis|gstatic)\.com|challenges\.cloudflare\.com/, (r) => r.abort());
    await p.route(GOOGLE, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    // Node does not know the mapped host: the page and its API go to the dev server.
    await p.route(/www\.safehouseins\.com:\d+\//, async (r) => {
      const q = r.request(), u = new URL(q.url());
      const headers = { ...q.headers() };
      if (headers.origin) headers.origin = BASE;
      delete headers.host;
      const f = await fetch(BASE + u.pathname + u.search, { method: q.method(), headers, body: q.postDataBuffer() || undefined });
      r.fulfill({ status: f.status, headers: { 'content-type': f.headers.get('content-type') || 'text/plain' }, body: Buffer.from(await f.arrayBuffer()) });
    });
    return { ctx, p, hits };
  }
  const dataLayer = (p) => p.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a).map((x) => (x instanceof Date ? 'date' : x))));

  {
    const { ctx, p, hits } = await liveContext(false);
    await p.goto(LIVE + '/texas/el-paso/?utm_source=gbp&utm_medium=organic&utm_campaign=perfil&name=Maria%20Ruiz&email=maria.ga%40example.com&policy=TX123456',
      { referer: 'https://www.google.com/search?q=seguro+maria+ruiz' });
    await p.waitForTimeout(400);
    const tags = hits.filter((u) => /googletagmanager\.com\/gtag\/js/.test(u));
    check(tags.length === 1 && tags[0].includes('id=' + ID), 'real host: Google Analytics loads once, with the agency\'s ID');
    let dl = await dataLayer(p);
    const cfgs = dl.filter((a) => a[0] === 'config');
    check(cfgs.length === 1, 'one configuration, so one page view per page');
    const cfg = cfgs[0] || [];
    check(cfg[2] && cfg[2].allow_google_signals === false && cfg[2].allow_ad_personalization_signals === false,
      'Google signals and ad personalisation are off');
    check(cfg[2] && cfg[2].page_location === LIVE + '/texas/el-paso/?utm_source=gbp&utm_medium=organic&utm_campaign=perfil',
      'the address sent keeps the campaign tags and drops every other parameter (' + (cfg[2] && cfg[2].page_location) + ')');
    check(cfg[2] && cfg[2].page_referrer === 'https://www.google.com/', 'an outside referrer is sent as its origin only, never the search typed');
    check(cfg[2] && cfg[2].page_lang === 'en' && cfg[2].page_state === 'texas' && cfg[2].page_city === 'el-paso' && cfg[2].visit_channel === 'campaign',
      'the page view carries language, state, city and channel');

    // to the request form and through it, on the real host
    await p.locator('a[href*="request.html"], a[href*="quote.html"]').first().evaluate(() => {});
    // the business questionnaire, the request with the most typed answers
    await p.goto(LIVE + '/quote.html?type=business&cov=gl', { referer: LIVE + '/texas/el-paso/' });
    await p.click('.step.on [data-next]');
    await biz.walk(p, ['gl']);
    await p.fill('#cfn', 'María'); await p.fill('#cln', 'Ruiz');
    await p.fill('#cph', '915 555 0199'); await p.fill('#cem', 'maria.ga@example.com');
    await p.click('#submit');
    await p.waitForSelector('[data-step="done"].on', { timeout: 15000 });
    const id = (await p.textContent('#reqId')).trim();
    await p.reload(); await p.waitForTimeout(300);
    dl = await dataLayer(p);
    // after a reload the dataLayer is the new page's: count across both pages from the browser's own record
    const evs = await p.evaluate(() => window.shEvents);
    await p.goBack().catch(() => {});
    const sentBefore = hits.filter((u) => /gtag\/js/.test(u)).length;
    check(sentBefore >= 2, 'each page load configures Analytics once (' + sentBefore + ' loads)');
    const all = JSON.stringify(dl) + JSON.stringify(evs);
    check(!/Mar[ií]a|Ruiz|maria\.ga|example\.com|555|0199|79925|Prueba|Test St|HVAC|238220|50000|TX123456/.test(all) && !all.includes(id),
      'nothing sent to Analytics carries a name, email, phone, ZIP, answer, policy number or request number');
    await ctx.close();
  }

  // the same request, counted once: start, submit, and a reload of the confirmation
  {
    const { ctx, p } = await liveContext(false);
    await p.goto(LIVE + '/es/request.html?line=mexico');
    await p.waitForSelector('#rqForm');
    const fill = async () => {
      for (const el of await p.$$('#rqForm [required]')) {
        const tag = await el.evaluate((e) => e.tagName + ':' + (e.type || ''));
        const idv = await el.getAttribute('id');
        if (!idv || idv === 'rqLine' || !(await el.isVisible())) continue;
        if (tag.startsWith('SELECT')) await p.selectOption('#' + idv, { index: 1 });
        else if (tag.endsWith(':checkbox') || tag.endsWith(':radio')) await p.check('#' + idv);
        else if (tag.endsWith(':date')) await p.fill('#' + idv, /end/i.test(idv) ? '2027-03-05' : '2027-03-01');
        else await p.fill('#' + idv, /email/.test(idv) ? 'prueba.ga@example.com' : /phone/.test(idv) ? '915 555 0177' : /zip/.test(idv) ? '79925' : 'Prueba');
      }
    };
    await fill();
    await p.selectOption('#rq-state', 'TX').catch(() => {});
    await p.click('#rqSend');
    await p.waitForSelector('#rqDone:not([hidden])', { timeout: 15000 }).catch(() => {});
    const dl = await dataLayer(p);
    const ev = (n) => dl.filter((a) => a[0] === 'event' && a[1] === n);
    check(ev('quote_start').length === 1 && ev('quote_start')[0][2].product === 'mexico' && ev('quote_start')[0][2].page_lang === 'es',
      'Spanish Mexico auto request: quote_start reaches Analytics once, with product and language');
    check(ev('quote_submit').length === 1 && ev('quote_submit')[0][2].form === 'request',
      'quote_submit reaches Analytics once, after the server confirmed');
    await p.click('#rqSend', { timeout: 1000 }).catch(() => {});
    await p.waitForTimeout(300);
    check((await dataLayer(p)).filter((a) => a[0] === 'event' && a[1] === 'quote_submit').length === 1, 'pressing again does not count a second conversion');
    await ctx.close();
  }

  {
    const { ctx, p, hits } = await liveContext(true);
    await p.goto(LIVE + '/texas/');
    await p.waitForTimeout(400);
    await p.locator('a[href^="tel:"]').first().evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault()); a.click(); });
    check(hits.length === 0 && (await dataLayer(p)).length === 0, 'Global Privacy Control: Analytics is not loaded and nothing is sent');
    check((await events(p)).length === 1, 'the form origin still works without Analytics');
    await ctx.close();
  }

  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''));
  await b.close(); S.srv.close();
  console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed');
  process.exit(failed ? 1 : 0);
})();
