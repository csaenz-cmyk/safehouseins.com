#!/usr/bin/env node
/*
A visit from one of the agency's ads, in a real browser against
tools/devserver.mjs: the server learns the screens it reached and nothing it
typed; a visit with no campaign, or with Global Privacy Control, is not counted.

  NODE_PATH=/opt/node22/lib/node_modules node tools/adsbrowser.js
*/
const { chromium } = require('playwright');
const biz = require('./bizbrowser.js');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) failed++; };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0';
const AD = (c) => '?utm_source=facebook&utm_medium=paid&utm_campaign=ad1&utm_content=' + c + '&fbclid=SECRET';

(async () => {
  const { start } = await import('./devserver.mjs');
  const S = await start(0, { AMS_DOCS_SECRET: 'shared' }), BASE = 'http://localhost:' + S.port, db = S.env.DB.raw;
  const b = await chromium.launch(), errors = [];
  const rows = () => { try { return db.prepare('SELECT * FROM ad_visits ORDER BY first_at, id').all(); } catch (e) { return []; } };
  async function open(url, gpc) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA });
    if (gpc) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
    await p.route(/fonts\.(googleapis|gstatic)\.com|challenges\.cloudflare\.com/, (r) => r.abort());
    await p.goto(BASE + url); await p.waitForTimeout(400);
    return { ctx, p };
  }
  // 1. Spanish: picks car, moves on, leaves
  {
    const { ctx, p } = await open('/es/quote' + AD('spanish'));
    let r = rows();
    check(r.length === 1 && r[0].campaign === 'ad1' && r[0].content === 'spanish' && r[0].lang === 'es' && r[0].step === 'type' && !r[0].started, 'arriving counts one visit, on the first screen, not started');
    await p.click('.step.on .opt:has(input[value=car])');
    await p.click('.step.on [data-next]'); await p.waitForTimeout(400);
    r = rows();
    check(r.length === 1 && r[0].started === 1 && r[0].product === 'car' && r[0].step === 'disclosure' && r[0].seen === '|type|disclosure|', 'choosing car and moving on: started, now on the next screen');
    await p.reload(); await p.waitForTimeout(400);
    check(rows().length === 1, 'a reload is the same visit');
    await ctx.close();
  }
  // 2. English: a whole business request
  {
    const { ctx, p } = await open('/quote' + AD('english') + '&type=business&cov=gl');
    check(rows().find((x) => x.content === 'english').started === 0, 'a product chosen by the link is not an answer');
    await p.click('.step.on [data-next]');
    await biz.walk(p, ['gl']);
    await p.fill('#cfn', 'María'); await p.fill('#cln', 'Ruiz'); await p.fill('#cph', '915 555 0101'); await p.fill('#cem', 'maria.ads@example.com');
    await p.click('#submit'); await p.waitForSelector('[data-step="done"].on', { timeout: 15000 }); await p.waitForTimeout(400);
    const x = rows().find((q) => q.content === 'english');
    check(x.submitted === 1 && x.product === 'business' && x.step === 'contact' && /\|biz:start\|/.test(x.seen) && /\|biz:gl\|/.test(x.seen) && /\|biz:review\|/.test(x.seen), 'a business request is followed screen by screen to the end');
    const id = (await p.textContent('#reqId')).trim(), all = JSON.stringify(rows());
    check(!/Ruiz|Mar[ií]a|maria\.ads|555|0101|79925|Prueba|Test St|HVAC|SECRET/.test(all) && !all.includes(id), 'no name, phone, email, answer, click value or request number is stored');
    await ctx.close();
  }
  // 3. an ad that opens another page, then the form
  {
    const { ctx, p } = await open('/texas/el-paso/cheap-car-insurance/' + AD('page'));
    check(rows().find((x) => x.content === 'page').seen === '|', 'another page: a visit that has not opened the form');
    await p.locator('.hact a.p').first().click(); await p.waitForLoadState('load'); await p.waitForTimeout(500);
    const r = rows().filter((x) => x.content === 'page');
    check(r.length === 1 && r[0].step === 'type' && r[0].landing === '/texas/el-paso/cheap-car-insurance/', 'the same visit continues on the form');
    await ctx.close();
  }
  // 4. the short request form
  {
    const { ctx } = await open('/es/request' + AD('mexico') + '&line=mexico');
    check(rows().find((x) => x.content === 'mexico').step === 'request', 'the short request form is a screen too');
    await ctx.close();
  }
  const n = rows().length;
  for (const [u, g, w] of [['/quote', false, 'no campaign'], ['/quote' + AD('gpc'), true, 'Global Privacy Control']]) {
    const { ctx, p } = await open(u, g);
    await p.click('.step.on .opt:has(input[value=car])'); await p.click('.step.on [data-next]'); await p.waitForTimeout(300);
    check(rows().length === n && await p.isVisible('[data-step=disclosure]'), w + ': the form works and nothing is counted');
    await ctx.close();
  }
  const r = await (await fetch(BASE + '/api/ad-stats?campaign=ad1', { headers: { 'x-site-secret': 'shared' } })).json();
  check(r.totals.visits === 4 && r.totals.submitted === 1 && r.totals.started === 2, 'the AMS reads 4 visits, 2 started, 1 finished');
  check((await fetch(BASE + '/api/ad-stats')).status === 401, 'and nobody without the secret does');
  check(!errors.length, 'no script errors ' + errors.slice(0, 3).join(' | '));
  await b.close(); S.srv.close();
  console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed'); process.exit(failed ? 1 : 0);
})();
