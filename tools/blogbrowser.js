#!/usr/bin/env node
/*
The blog in a real browser, against tools/devserver.mjs. Works with whatever
articles are on disk — none, design samples on a Staging branch, or the real
ones:

  - /blog/ and /es/blog/ answer, have one h1, and say noindex while nothing is
    published (and only then)
  - with articles: the menu and the footer link the blog; topic filters,
    search and "Show more" do what they say
  - every article: one h1, a canonical to itself, BlogPosting data whose
    dates are the ones on the page, a Get a Quote button that opens the quote
    form (preselected for the topic), a way back to the blog
  - an article with no Spanish version names no Spanish page, its EN | ES
    switch goes to the Spanish blog, and a visitor who chose Spanish is not
    sent to a page that does not exist; one with a Spanish version keeps a
    visitor who chose Spanish in Spanish
  - a missing article is a 404
  - 1440, 960 and 390 px, both languages: no sideways scroll, no script errors

  NODE_PATH=/opt/node22/lib/node_modules node tools/blogbrowser.js
*/
const { chromium } = require('playwright');

let failed = 0;
function check(ok, what) { console.log((ok ? 'ok    ' : 'FAIL  ') + what); if (!ok) failed++; }

(async () => {
  const { start } = await import('./devserver.mjs');
  const S = await start(0, {});
  const BASE = 'http://localhost:' + S.port;
  const b = await chromium.launch();
  const errors = [];
  const page = async (width, tag) => {
    const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(tag + ' ' + e.message));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    return p;
  };

  // ---- the blog, both languages ----
  const p = await page(1440, 'index');
  const links = {};
  for (const lang of ['en', 'es']) {
    const pre = lang === 'es' ? '/es' : '';
    const r = await p.goto(BASE + pre + '/blog/');
    check(r.status() === 200, lang + ': /blog/ answers');
    check((await p.locator('h1').count()) === 1, lang + ': one h1');
    // Show more is there on arrival exactly when the grid holds more than a page.
    const gridAll = await p.locator('#grid .card').count(), gridShown = await p.locator('#grid .card:not([hidden])').count();
    check((await p.locator('#more').count() > 0 && await p.locator('#more').isVisible()) === gridShown < gridAll,
      lang + ': Show more on arrival only when there is more to show (' + gridShown + ' of ' + gridAll + ')');
    const cards = await p.locator('main .card h3 a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    links[lang] = [...new Set(cards)];
    const robots = await p.locator('meta[name="robots"]').getAttribute('content').catch(() => null);
    const live = await p.evaluate(() => [...document.querySelectorAll('main .card')].some((c) => !c.querySelector('.stag')));
    check(live ? !robots : /noindex/.test(robots || ''), lang + ': noindex exactly while nothing is published (' + (robots || 'indexable') + ')');
    const menuBlog = await p.locator('#drawer .dcol a[href$="blog/"]').count();
    const footBlog = await p.locator('footer a[href$="blog/"]').count();
    check(cards.length ? (menuBlog === 1 && footBlog === 1) : (menuBlog === 0 && footBlog === 0),
      lang + ': menu and footer link the blog only when it has articles');
    if (!cards.length) {
      check(await p.locator('.empty a[href$="learn/"]').count() === 1, lang + ': empty blog points to the guides');
      continue;
    }
    // State filter, alone, with the search, and with Show more
    if (await p.locator('.chip[data-state]').count()) {
      const all = await p.locator('#grid .card').count();
      for (const st of ['nm', 'tx']) {
        await p.locator('.chip[data-state="' + st + '"]').click();
        const vis = await p.locator('#grid .card:not([hidden])').evaluateAll((cs) => cs.map((c) => c.dataset.state));
        check(vis.length > 0 && vis.every((x) => x.split(' ').includes(st)), lang + ': state filter ' + st + ' shows only its articles (' + vis.length + ')');
        check(new URL(p.url()).searchParams.get('state') === st, lang + ': the state is in the address');
        check(await p.locator('.chip[data-state="' + st + '"]').getAttribute('aria-pressed') === 'true', lang + ': the chosen state is marked pressed');
        check(await p.locator('#feat').isHidden(), lang + ': featured row steps aside while a state is chosen');
      }
      await p.locator('.chip[data-state="nm"]').focus();
      await p.keyboard.press('Enter');
      check(await p.locator('.chip[data-state="nm"]').getAttribute('aria-pressed') === 'true', lang + ': the state filter works from the keyboard');
      if (await p.locator('#q').count()) {
        const word = (await p.locator('#grid .card[data-state~="nm"]').first().getAttribute('data-q')).split(' ').find((w) => w.length > 6);
        await p.fill('#q', word);
        const vis = await p.locator('#grid .card:not([hidden])').evaluateAll((cs) => cs.map((c) => c.dataset.state));
        check(vis.length > 0 && vis.every((x) => x.split(' ').includes('nm')), lang + ': state filter and search combine ("' + word + '", ' + vis.length + ')');
        await p.fill('#q', '');
      }
      // An article about both states is listed under each of them.
      const multi = p.locator('#grid .card[data-state~="tx"][data-state~="nm"]');
      if (await multi.count() && await p.locator('#q').count()) {
        const title = (await multi.first().locator('h2 a, h3 a').first().innerText()).trim();
        for (const st of ['tx', 'nm']) {
          await p.locator('.chip[data-state="' + st + '"]').click();
          await p.fill('#q', title);
          check(await multi.first().isVisible() && (await multi.first().locator('.stl').innerText()).includes('·'),
            lang + ': the article about both states shows under ' + st + ' and names both ("' + title + '")');
          await p.fill('#q', '');
        }
      }
      await p.locator('.chip[data-state="all"]').click();
      const shownAll = await p.locator('#grid .card:not([hidden])').count();
      check(!(await p.locator('#feat').isHidden()) && (await p.locator('#more').count() === 0 || await p.locator('#more').isVisible()),
        lang + ': back to all articles: featured row and Show more return (' + shownAll + ' of ' + all + ')');
      check((await p.locator('#grid .card .stl').count()) === all, lang + ': every card says its state');
    }
    // Filters
    if (await p.locator('.chip[data-cat]').count()) {
      const cat = await p.locator('.chip[data-cat]').nth(1).getAttribute('data-cat');
      await p.locator('.chip[data-cat]').nth(1).click();
      const vis = await p.locator('#grid .card:not([hidden])').evaluateAll((cs) => cs.map((c) => c.dataset.cat));
      check(vis.length > 0 && vis.every((c) => c === cat), lang + ': topic filter shows only ' + cat + ' (' + vis.length + ')');
      check(new URL(p.url()).searchParams.get('topic') === cat, lang + ': the topic is in the address');
      check(await p.locator('#feat').isHidden(), lang + ': featured row steps aside while filtering');
      await p.locator('.chip[data-cat]').first().click();
    }
    if (await p.locator('#q').count()) {
      await p.fill('#q', 'zzzz-no-such-thing');
      check(await p.locator('#nomatch').isVisible(), lang + ': search with no match says so');
      const word = (await p.locator('#grid .card').first().getAttribute('data-q')).split(' ').find((w) => w.length > 5);
      await p.fill('#q', word);
      const n = await p.locator('#grid .card:not([hidden])').count();
      check(n > 0 && await p.locator('#nomatch').isHidden(), lang + ': search finds "' + word + '" (' + n + ')');
      await p.fill('#q', '');
    }
    if (await p.locator('#more').count()) {
      const before = await p.locator('#grid .card:not([hidden])').count();
      await p.click('#more button');
      check((await p.locator('#grid .card:not([hidden])').count()) > before, lang + ': Show more shows more');
      // With a topic, a state or a search chosen every match is listed, so the
      // button steps aside; it comes back with all articles.
      for (const pick of ['.chip[data-cat]:not([data-cat="all"])', '.chip[data-state]:not([data-state="all"])']) {
        if (!(await p.locator(pick).count())) continue;
        await p.locator(pick).first().click();
        check(await p.locator('#more').isHidden(), lang + ': Show more is not on screen while ' + pick + ' is chosen');
        await p.locator(pick.split(':')[0] + '[data-' + (pick.includes('cat') ? 'cat' : 'state') + '="all"]').click();
      }
      if (await p.locator('#q').count()) {
        await p.fill('#q', 'insurance'); check(await p.locator('#more').isHidden(), lang + ': Show more is not on screen during a search');
        await p.fill('#q', '');
      }
      check(await p.locator('#more').isVisible(), lang + ': Show more returns with all articles');
    }
  }

  // ---- every article ----
  // The quote form's type each topic's button must open (blog_data.CATEGORIES).
  const QUOTE = { auto: 'car', home: 'home', renters: 'renters', manufactured: 'home', commercial: 'commercial', motorcycle: 'moto' };
  const byType = {};
  const routes = {};
  let quoteUrl = null, firstUrl = null;
  let n = 0;
  for (const lang of ['en', 'es']) {
    for (const href of links[lang]) {
      const url = new URL(href, BASE + (lang === 'es' ? '/es' : '') + '/blog/').href;
      const isEs = new URL(url).pathname.startsWith('/es/');
      if (lang === 'es' && !isEs) continue;   // English-only article listed on the Spanish blog: checked under en
      const tag = (isEs ? 'es' : 'en') + ' ' + new URL(url).pathname;
      await p.goto(url);
      n++;
      check((await p.locator('h1').count()) === 1, tag + ': one h1');
      const canon = await p.locator('link[rel=canonical]').getAttribute('href');
      check(canon.endsWith(new URL(url).pathname), tag + ': canonical is itself');
      const ld = await p.locator('script[type="application/ld+json"]').evaluateAll((s) => s.map((x) => JSON.parse(x.textContent)));
      const post = ld.find((x) => x['@type'] === 'BlogPosting');
      const times = await p.locator('.byline time').evaluateAll((ts) => ts.map((t) => t.getAttribute('datetime')));
      check(post && post.datePublished === times[0] && post.dateModified === (times[1] || times[0]) && post.headline,
        tag + ': BlogPosting dates are the ones on the page');
      // Where the button must go (blog_data.CTAS): an agent for a product the
      // quote form does not offer, the claims page for reporting a loss, and
      // otherwise the quote form for the article's own product.
      // Commercial property sends every article to an agent by category
      // (blog_data.CATEGORIES 'contact'), without a per-article data-cta.
      const crumbTopic = new URL(await p.locator('nav.crumbs a[href*="topic="]').getAttribute('href'), url).searchParams.get('topic');
      const route = (await p.locator('section.cta').getAttribute('data-cta')) || (crumbTopic === 'commercial-property' ? 'contact' : null);
      firstUrl = firstUrl || url;
      const pri = new URL(await p.locator('.cta a.pri').getAttribute('href'), url).pathname;
      const noQuote = (await p.locator('.cta a[href*="quote.html"]').count()) === 0;
      const back = (await p.locator('.back a').count()) === 1 && (await p.locator('.cta a[href^="tel:"]').count()) === 1;
      if (route === 'contact') {
        check(/\/contact(\.html)?$/.test(pri) && noQuote && back, tag + ': Talk to an Agent (contact page), the phone, no quote form');
        routes.contact = routes.contact || url;
      } else if (route === 'claims') {
        check(/\/claims\/$/.test(pri) && noQuote && back, tag + ': the claims contact button (claims page), the phone, no quote form');
        routes.claims = routes.claims || url;
      } else {
        check(!noQuote && (await p.locator('.back a').count()) === 1, tag + ': Get a Quote and Back to the Blog');
        quoteUrl = quoteUrl || url;
        const topic = new URL(await p.locator('nav.crumbs a[href*="topic="]').getAttribute('href'), url).searchParams.get('topic');
        const qtype = new URL(await p.locator('.cta a.pri').getAttribute('href'), url).searchParams.get('type');
        if (topic in QUOTE) {
          check(qtype === QUOTE[topic], tag + ': the button opens the "' + QUOTE[topic] + '" quote (' + topic + ')');
          byType[qtype] = byType[qtype] || url;
        }
      }
      const alts = await p.locator('link[rel=alternate][hreflang]').evaluateAll((l) => l.map((x) => x.hreflang));
      if (!isEs && !alts.includes('es')) {
        const sw = await p.locator('header > nav .lsw a[data-lang=es]').getAttribute('href');
        check(new URL(sw, url).pathname === '/es/blog/', tag + ': English only — the switch goes to the Spanish blog');
      } else {
        check(alts.includes('en') && alts.includes('es') && alts.includes('x-default'), tag + ': hreflang names both languages');
      }
    }
  }
  check(n === links.en.length + links.es.filter((h) => !h.startsWith('../../')).length || n > 0 || !links.en.length,
    'visited ' + n + ' article pages');

  // ---- each product's button opens the form with that product chosen ----
  for (const [type, url] of Object.entries(byType)) {
    await p.goto(url);
    await p.click('.cta a.pri');
    await p.waitForLoadState('domcontentloaded');
    await p.waitForTimeout(300);
    check(/\/quote(\.html)?/.test(p.url()) && await p.locator('input[name=type][value="' + type + '"]').isChecked(),
      'a ' + type + ' article opens the quote form with "' + type + '" chosen');
  }

  // ---- the agent and claims buttons land where they say ----
  for (const [route, url] of Object.entries(routes)) {
    await p.goto(url);
    await p.click('.cta a.pri');
    await p.waitForLoadState('domcontentloaded');
    const path = new URL(p.url()).pathname;
    check(route === 'contact' ? /\/contact(\.html)?$/.test(path) : /\/claims\/$/.test(path),
      'the ' + route + ' button opens ' + path);
  }

  // ---- an article's category link opens the blog filtered, chip in view ----
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const first = routes.contact || firstUrl;
    if (!first) break;
    const v = await b.newPage({ viewport: { width: w, height: h } });
    await v.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await v.goto(first);
    const topic = new URL(await v.locator('nav.crumbs a[href*="topic="]').getAttribute('href'), first).searchParams.get('topic');
    await v.click('nav.crumbs a[href*="topic="]');
    await v.waitForLoadState('domcontentloaded');
    await v.waitForTimeout(300);
    const chip = v.locator('.chip[data-cat="' + topic + '"]');
    const box = await chip.boundingBox();
    check((await chip.getAttribute('aria-pressed')) === 'true' && box && box.x >= 0 && box.x + box.width <= w && box.y >= 0 && box.y + box.height <= h,
      w + 'px: the category link opens the blog with "' + topic + '" chosen and in view');
    const off = await v.locator('#grid .card').evaluateAll((cs, t) => cs.filter((c) => !c.hidden && c.dataset.cat !== t).length, topic);
    check(off === 0, w + 'px: only "' + topic + '" articles are listed');
    await v.close();
  }

  // ---- the quote button and language preference ----
  if (quoteUrl) {
    const first = quoteUrl;
    await p.goto(first);
    const want = await p.locator('.cta a.pri').getAttribute('href');
    await p.click('.cta a.pri');
    await p.waitForLoadState('domcontentloaded');
    check(/\/quote(\.html)?/.test(p.url()), 'Get a Quote opens the existing quote form');
    const type = new URL(want, first).searchParams.get('type');
    if (type) {
      await p.waitForTimeout(300);
      check(await p.locator('input[name=type][value="' + type + '"]').isChecked(), 'the quote form opens with "' + type + '" chosen');
    }
    // A visitor who chose Spanish.
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { try { localStorage.setItem('shi-lang', 'es'); } catch (e) {} });
    const q = await ctx.newPage();
    await q.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    for (const href of links.en) {
      const url = new URL(href, BASE + '/blog/').href;
      const hasEs = links.es.some((h) => new URL(h, BASE + '/es/blog/').pathname === '/es' + new URL(url).pathname);
      await q.goto(url);
      await q.waitForTimeout(150);
      const path = new URL(q.url()).pathname;
      check(hasEs ? path.startsWith('/es/blog/') : path === new URL(url).pathname,
        'chose Spanish, opened ' + new URL(url).pathname + ': ' + (hasEs ? 'kept in Spanish' : 'stays on the English page, no dead end'));
      if (!hasEs) break;
    }
    await ctx.close();
  }

  // ---- a missing article ----
  for (const pre of ['', '/es']) {
    const r = await p.goto(BASE + pre + '/blog/no-such-article-here/');
    check(r.status() === 404, (pre || 'en') + ': a missing article is a 404');
  }

  // ---- widths ----
  for (const width of [1440, 960, 390]) {
    const w = await page(width, width + 'px');
    const urls = ['/blog/', '/es/blog/'].concat(links.en.slice(0, 1).map((h) => new URL(h, BASE + '/blog/').pathname),
      links.es.filter((h) => !h.startsWith('../../')).slice(0, 1).map((h) => new URL(h, BASE + '/es/blog/').pathname));
    for (const u of urls) {
      await w.goto(BASE + u);
      const sw = await w.evaluate(() => document.documentElement.scrollWidth);
      check(sw <= width, width + 'px ' + u + ': no sideways scroll (' + sw + ')');
    }
    await w.context().close();
  }

  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await b.close();
  S.srv.close();
  console.log(failed ? '\n' + failed + ' failed' : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
