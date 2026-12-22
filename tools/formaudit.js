/* Every screen of every form, on every size of device: phones from 320 px,
   tablets both ways up, laptops and wide monitors, in both languages.

     NODE_PATH=/opt/node22/lib/node_modules node tools/formaudit.js [url] [--only car,home] [--shots dir]

   It answers "yes" wherever it can, so the follow-up questions show too, and
   on each screen, at each width, it looks for what a person would call broken:
   sideways scroll, a control off the screen or on top of another, text cut
   off, a target too small to tap, a box that makes an iPhone zoom (under
   16 px), a field nobody named, grey text too light to read, a word that never
   got translated or filled in, a picture that did not load, a script error.

   With no url it starts tools/devserver.mjs. It never presses Submit. */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i < 0 ? '' : argv.splice(i, 2)[1]; };
const ONLY = opt('--only').split(',').filter(Boolean), SHOTS = opt('--shots');
const URL_ = (argv[0] || '').replace(/\/$/, '');
const TOUCH = [[320, 568], [360, 740], [390, 844], [430, 932], [600, 960], [768, 1024], [820, 1180], [844, 390], [1024, 768], [1180, 820]];
const MOUSE = [[1024, 700], [1100, 760], [1280, 800], [1440, 900], [1920, 1080]];
const SHOT_AT = [390, 820, 1440];
const SOON = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10), PAST = '2024-05-12';

// Runs in the page. Returns a list of [kind, where].
function look({ touch, deep }) {
  const out = [], W = document.documentElement.clientWidth;
  const add = (k, el, x) => out.push([k, (el ? (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && el.className.baseVal === undefined ? '.' + String(el.className).split(' ')[0] : '')) + ' "' + (el.innerText || el.value || el.name || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40) + '"' : '') + (x ? ' ' + x : '')]);
  const vis = (e) => { if (!e.getClientRects().length) return false; if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false; const s = getComputedStyle(e); return +s.opacity > 0.05; };
  const hiddenInput = (e) => { const s = getComputedStyle(e); return +s.opacity < 0.05 || e.getBoundingClientRect().width <= 2; };
  if (document.documentElement.scrollWidth > innerWidth) {
    const w = [...document.body.querySelectorAll('*')].filter((e) => vis(e) && e.getBoundingClientRect().right > W + 1).slice(0, 2);
    add('sideways scroll', w[0], document.documentElement.scrollWidth + '>' + innerWidth);
  }
  const root = [...document.querySelectorAll('dialog[open],[role=dialog]')].find(vis) || document.querySelector('.step.on') || document.querySelector('main') || document.body;
  const scope = [...new Set([...root.querySelectorAll('*'), ...document.querySelectorAll('.crumb *, .qsteps *, .qside *')])].filter(vis);
  const seen = {};
  if (deep) document.querySelectorAll('[id]').forEach((e) => { if (seen[e.id]) add('two things with one id', e); seen[e.id] = 1; });
  // --- targets
  const targets = scope.filter((e) => e.matches('button,select,textarea,summary,a[href],input:not([type=hidden])') && e.name !== 'website' && !e.closest('[aria-hidden=true]') && !(e.matches('input') && hiddenInput(e)))
    
      .filter((e) => !e.matches('[type=checkbox],[type=radio]') || !e.closest('label'))   // its label is the target
    .concat(scope.filter((e) => e.matches('label') && !e.closest('[aria-hidden=true]') && e.querySelector('input[type=radio],input[type=checkbox],input[type=file]')));
  for (const e of targets) {
    const r = e.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) add('off the screen', e);
    const inText = e.matches('a') && getComputedStyle(e).display === 'inline';
    // A link in a list (footer, crumbs) needs 24px; what is pressed to answer or go on, 40.
    const small = e.matches('.tipq,.tip button') || (e.matches('a') && !/btn|act|card|dway/.test(e.className));
    const needs = touch && !inText && !e.disabled;
    if (needs && (r.height < (small ? 24 : 40) || r.width < (small ? 24 : 40))) add('small target', e, Math.round(r.width) + 'x' + Math.round(r.height));
    if (touch && e.matches('select,textarea,input:not([type=checkbox]):not([type=radio]):not([type=file])') && parseFloat(getComputedStyle(e).fontSize) < 16) add('iPhone zooms in', e, getComputedStyle(e).fontSize);
    if (e.matches('select,textarea,input')) {
      const named = e.labels && [...e.labels].some((l) => l.textContent.trim()) || e.getAttribute('aria-label') || document.getElementById(e.getAttribute('aria-labelledby') || '-');
      if (!named) add('field with no name', e);
    } else if (!(e.innerText || '').trim() && !e.getAttribute('aria-label') && !e.querySelector('[aria-label],img[alt]')) add('button with no name', e);
  }
  // --- one control on top of another
  const inline = (e) => e.matches('a') && getComputedStyle(e).display === 'inline';
  const rects = targets.map((e) => e.getBoundingClientRect());
  for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) {
    const a = targets[i], b = targets[j], p = rects[i], q = rects[j];
    if (p.bottom <= q.top || q.bottom <= p.top || inline(a) || inline(b) || a.contains(b) || b.contains(a)) continue;
    const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (w > 3 && h > 3) add('overlap', a, 'with ' + (b.id || (b.innerText || '').slice(0, 30)));
  }
  // --- text
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  for (const e of scope) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!own || !/[\p{L}\d]/u.test(own) || e.closest('.sr,.vh,[aria-hidden=true]') || e.clientWidth && e.getBoundingClientRect().width <= 2) continue;
    const s = getComputedStyle(e), t = own.replace(/\s+/g, ' ');
    if (deep && /undefined|\bnull\b|\bNaN\b|\[object|\{\w+\}|^x$|&\w+;|\b(quote|err|ui|page|q|o)\.[a-z]+(\.|$)/.test(t)) add('a word that was never filled in', e);
    if (s.display !== 'inline' && e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible' && s.textOverflow !== 'ellipsis' && s.whiteSpace !== 'pre') add('text cut off', e);
    // its box spills out of the control or card that holds it
    if (W < 500 && s.display !== 'inline' && !e.querySelector('.vh') && !e.closest('header a,.marq,[class*=strip]')) { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); if (q.width && (q.left < 9 || q.right > W - 9)) add('text against the edge', e); }
    const box = e.closest('.pill span,.btn,button,.opt,.qcard,.sidec'), rg = document.createRange(); rg.selectNodeContents(e);
    if (box && !e.querySelector('.vh')) { const r = rg.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.width && (r.right > b.right + 1 || r.left < b.left - 1)) add('text spills out', e); }
    if (!deep || e.matches(':disabled,option') || e.closest(':disabled')) continue;
    let bg = null, n = e;
    for (; n; n = n.parentElement) { const c = getComputedStyle(n); if (c.backgroundImage !== 'none') { bg = 0; break; } const k = rgb(c.backgroundColor); if (k.length === 3 || k[3] > 0.98) { bg = k; break; } }
    if (bg) {
      const L = lum(rgb(s.color)), M = lum(bg), ratio = (Math.max(L, M) + 0.05) / (Math.min(L, M) + 0.05);
      const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
      if (ratio < (big ? 3 : 4.5) - 0.05) add('hard to read', e, ratio.toFixed(1) + ':1 ' + s.fontSize);
    }
    if (parseFloat(s.fontSize) < 11) add('tiny text', e, s.fontSize);
  }
  document.querySelectorAll('.step.on img, main img').forEach((i) => { if (vis(i) && i.complete && !i.naturalWidth) add('picture missing', i, i.src); });
  return out;
}

// Everything the visitor reads on this screen, to compare the two languages.
const words = (p) => p.evaluate(() => [...(document.querySelector('.step.on') || document.querySelector('main') || document.body).querySelectorAll('h1,h2,h3,h4,label,p,small,button,summary,span,b,option,th,dt,legend,em,li')]
  .filter((e) => e.tagName === 'OPTION' || e.getClientRects().length).map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim()).filter((t) => / .* /.test(t)));

const T = { first: 'Ana', last: 'Prueba', dob: '05/12/1990', addr: '100 Example Street', city: 'El Paso', zip: '79925', cfn: 'Ana', cln: 'Prueba', cph: '9155550100', cem: 'test@example.com' };
async function fill(p, scope) {
  for (let pass = 0; pass < 5; pass++) {
    // "Yes" wherever there is one, so what depends on it shows.
    const did = await p.evaluate((sc) => {
      let n = 0; const R = document.querySelector(sc); if (!R) return 0;
      const vis = (e) => (e.closest('label') || e).getClientRects().length > 0;
      const by = {}; R.querySelectorAll('input[type=radio],input[type=checkbox]').forEach((r) => { if (vis(r) && r.name) (by[r.name] = by[r.name] || []).push(r); });
      for (const k in by) { if (by[k].some((r) => r.checked) || by[k][0].hasAttribute('data-tried')) continue; by[k][0].setAttribute('data-tried', '');
        const r = by[k].find((x) => /^(Agree|Yes|Monday)/.test(x.value)) || by[k][0]; if (/consent|sms|mkt/i.test(r.id + r.name)) continue; r.click(); n++; }
      return n;
    }, scope);
    let n = did;
    for (const el of await p.$$(`${scope} select, ${scope} textarea, ${scope} input:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([type=file])`)) {
      if (!await el.isVisible().catch(() => false) || await el.inputValue()) continue;
      const a = await el.evaluate((e) => ({ s: e.tagName === 'SELECT', k: e.dataset.k || e.dataset.f || e.id || e.name || '', type: e.type, off: e.disabled || e.readOnly || e.name === 'website', o: [...(e.options || [])].map((o) => o.value).filter(Boolean) }));
      if (a.off) continue;
      if (a.s) { if (a.o.length) { await el.selectOption(a.k === 'st' ? 'TX' : a.o.find((x) => /for-hire|Restaurant|Quote for|Financed/.test(x)) || a.o[0]).catch(() => {}); n++; } continue; }
      const v = T[a.k] || (/dob|birth/i.test(a.k) ? T.dob : /cdlYears/.test(a.k) ? '5' : a.type === 'date' ? (/dob|past|retro|claim/i.test(a.k) ? PAST : SOON) : a.type === 'email' ? T.cem : /year|yr|built/i.test(a.k) ? '1995' : /zip/i.test(a.k) ? '79925' : /ph|tel/i.test(a.k + a.type) ? T.cph : /vin/i.test(a.k) ? '1HGCM82633A004352' : a.type === 'textarea' ? 'A short description for a test, long enough.' : '20');
      if (a.type === 'date') await el.fill(v).catch(() => {}); else await el.type(v).catch(() => {});
      n++;
    }
    if (!n) break;
    await p.waitForTimeout(60);
  }
}

async function run(b, base, form, lang, touch, bag) {
  const tag = `${form.id} ${lang} ${touch ? 'touch' : 'mouse'}`, sizes = touch ? TOUCH : MOUSE;
  const c = await b.newContext({ viewport: { width: sizes[0][0], height: sizes[0][1] }, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  const p = await c.newPage(); let screens = 0;
  p.on('pageerror', (e) => bag('script error', tag, String(e).slice(0, 120)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS/.test(m.text())) bag('console error', tag, m.text().slice(0, 120)); });
  await p.goto(base + (lang === 'es' ? '/es' : '') + form.path);
  const inspect = async (name) => {
    screens++;
    for (const [i, [w, h]] of sizes.entries()) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(25);
      for (const [k, x] of await p.evaluate(look, { touch, deep: !i })) bag(k, `${form.id}/${name}`, x, w, lang);
      if (SHOTS && SHOT_AT.includes(w)) {
        await p.screenshot({ path: path.join(SHOTS, `${form.id}-${lang}-${w}-${String(screens).padStart(2, '0')}-${name}.png`), fullPage: true });
        // A full-page picture leaves the page believing it has a mouse.
        if (touch) await (await c.newCDPSession(p)).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      }
    }
    await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
    return words(p);
  };
  const text = await form.walk(p, inspect, fill);
  await c.close();
  return { screens, text };
}

const quote = (type) => ({ id: type, path: '/quote.html', walk: async (p, inspect, fill) => {
  const text = {}, name = () => p.evaluate(() => { const s = document.querySelector('.step.on').dataset.step; const q = s === 'biz' && document.querySelector('#bizRoot .bq'); return q ? 'biz-' + q.dataset.page : s; });
  if (type === 'car') text.type = await inspect('type');
  await p.click(`input[name=type][value=${type}] ~ .tx`);
  let last = '', same = 0;
  for (let n = 0; n < 45; n++) {
    const s = await name(), biz = s.startsWith('biz');
    const sc = biz ? '#bizRoot' : '.step.on';
    if (s === last) { if (++same > 3) { text['STUCK ' + s] = [await p.evaluate(() => [...document.querySelectorAll('.step.on .err,.step.on .bad,.step.on .fe')].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).join(' | '))]; break; } } else same = 0;
    if (s !== 'type') {
      if (s !== last && !biz && !/contact/.test(s)) {   // the screen with its error showing, before any answer
        const b = await p.$('.step.on [data-next]'); if (b && !/^r[A-Z]|missing|hreview/.test(s) && /car|moto/.test(type)) await b.click();
        if (await name() !== s) continue;
      }
      if (biz) { for (const add of await p.$$('#bizRoot [data-add]')) if (await add.isVisible()) await add.click(); if (/coverages/.test(s)) { for (const l of await p.$$('input[name=bqcov]')) if (type === 'business' && await l.evaluate((e) => e.value !== 'advice' && !e.checked)) await l.evaluate((e) => e.click()); } else await fill(p, sc); }
      else await fill(p, sc);
      if (s !== last) text[s] = await inspect(s);
    }
    if (s === 'contact') break;
    last = s;
    await p.click(biz ? '#bizRoot [data-bq="next"]' : '.step.on [data-next]').catch(() => {});
    await p.waitForTimeout(320);
  }
  return text;
} });
const single = (id, path_, before) => ({ id, path: path_, walk: async (p, inspect, fill) => {
  const text = {};
  if (before) await before(p);
  text.open = await inspect('open');
  await fill(p, 'main'); text.filled = await inspect('filled');
  return text;
} });
const FORMS = [...['car', 'home', 'moto', 'renters', 'commercial', 'business'].map(quote),
  single('request-mexico', '/request.html?line=mexico'), single('request-mobilehome', '/request.html?line=mobilehome'),
  single('upload', '/upload.html'), single('contact-page', '/contact.html'),
  single('id-card', '/id-card/index.html'), single('lienholder', '/lienholder/index.html'), single('pay', '/pay/index.html'), single('claims', '/claims/index.html'),
  { id: 'review', path: '/review.html', walk: async (p, inspect, fill) => {
    const t = { open: await inspect('open') };
    await p.click('#rvBad'); await p.waitForTimeout(300); await fill(p, 'main'); t.bad = await inspect('bad');
    await p.reload(); await p.click('#rvGood'); await p.waitForTimeout(400); t.good = await inspect('good');
    return t; } },
  { id: 'careers', path: '/careers.html', walk: async (p, inspect, fill) => {
    const t = {}, step = () => p.evaluate(() => document.querySelector('.wz-pane:not([hidden])').dataset.step);
    await p.evaluate(() => document.querySelector('#apply').scrollIntoView());
    for (let n = 0; n < 5; n++) {
      const s = await step();
      if (n < 4) { await p.click('#wzNext'); await p.waitForTimeout(200); }      // with its errors showing
      await fill(p, '.wz-pane:not([hidden])'); t['step' + s] = await inspect('step' + s);
      if (n === 4) break;
      const f = await p.$('.wz-pane:not([hidden]) input[type=file]'); if (f) await f.setInputFiles({ name: 'resume.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
      await p.click('#wzNext'); await p.waitForTimeout(500);
      if (await step() === s) { t['STUCK step ' + s] = [await p.evaluate(() => document.querySelector('.wz-pane:not([hidden])').innerText.slice(0, 200))]; break; }
    }
    return t; } }];

(async () => {
  let base = URL_, S = null;
  if (!base) { const { start } = await import('./devserver.mjs'); S = await start(0); base = 'http://localhost:' + S.port; }
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch(), found = new Map(), texts = {}, counts = [];
  const bag = (k, where, x, w, lang) => { const key = k + ' · ' + x.replace(/ \d+x\d+$/, ''), e = found.get(key) || { w: new Set(), l: new Set(), at: new Set() }; e.at.add(where); if (w) e.w.add(w); if (lang) e.l.add(lang); found.set(key, e); };
  const jobs = [];
  for (const f of FORMS) if (!ONLY.length || ONLY.includes(f.id)) for (const lang of ['en', 'es']) for (const touch of [true, false]) jobs.push([f, lang, touch]);
  await Promise.all([0, 1, 2, 3, 4].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) {
    const [f, lang, touch] = j;
    try { const r = await run(b, base, f, lang, touch, bag); counts.push(`${f.id} ${lang} ${touch ? 'touch' : 'mouse'}: ${r.screens}`); if (touch) (texts[f.id] = texts[f.id] || {})[lang] = r.text; for (const k in r.text) if (/^STUCK/.test(k)) bag('stuck', f.id, k + ' ' + r.text[k]); }
    catch (e) { bag('the audit stopped', `${f.id} ${lang} ${touch}`, String(e).split('\n')[0]); }
  } }));
  for (const f in texts) for (const s in texts[f].en || {}) { const es = new Set((texts[f].es || {})[s] || []); for (const t of texts[f].en[s]) if (es.has(t) && /[a-z]{3}/i.test(t)) bag('same words in both languages', f + '/' + s, t.slice(0, 90)); }
  await b.close();
  console.log(counts.sort().join('\n'));
  const rows = [...found].map(([k, e]) => k + '  [' + [...e.w].sort((x, y) => x - y).join(',') + (e.l.size ? ' ' + [...e.l].join('/') : '') + ']  ' + [...e.at].slice(0, 3).join(', ') + (e.at.size > 3 ? ' +' + (e.at.size - 3) : '')).sort();
  console.log('\n' + rows.join('\n') + '\n\n' + (rows.length ? rows.length + ' findings' : 'nothing found'));
  process.exit(rows.length ? 1 : 0);
})();
