/* Safe House Insurance — where a visit came from, and what it led to.

   Three jobs, one small file on every page:

   1. Remember, for this browser tab only (sessionStorage, no cookie), the first
      page of the visit, the site that sent the visitor and the campaign tags on
      that first address. The two forms attach it to a request (shOrigin()), so
      the agency can read "came from the Fort Bliss page, via Google".

   2. Report conversions to Google Analytics 4 — only when the page was built
      with a measurement ID (nap.GA4_ID), only on the real site, and never for a
      browser that sends Global Privacy Control or Do Not Track. Everywhere
      else, Staging previews included, events are only kept in window.shEvents
      so a test can read them; nothing leaves the browser.

   3. For a visit that came from one of the agency's own ads (its link carries
      utm_campaign), tell this site's server which screen of the form it has
      reached (/api/visit, server/visits.js), so the owner sees how many
      started, finished and left, and where. A random number for this tab, the
      ad's tags, the language, the product and the screen's name; never an
      answer. Not for Global Privacy Control or Do Not Track.

   What is never sent: a name, phone, email, address, ZIP code, request number
   or anything a visitor typed. An event says which page, which language, which
   product and which kind of click — nothing about who.

   Events: quote_start, quote_submit, click_to_call, click_to_text.
   Each fires once: a form start once per form per visit, a submit once per
   request, a click once per press. docs/analytics.md has the whole list. */
(function () {
  'use strict';
  if (window.shTrack) return;
  var d = document, w = window;
  var tag = d.currentScript || d.querySelector('script[data-sh-track]');
  var GA = (tag && tag.getAttribute('data-ga')) || '';
  var LIVE = /^(www\.)?safehouseins\.com$/.test(location.hostname);
  var OPTOUT = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || w.doNotTrack === '1';
  var path = location.pathname;
  var lang = /^\/es(\/|$)/.test(path) ? 'es' : 'en';

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function short(s, n) { return String(s || '').replace(/[<>`\\\u0000-\u001f]/g, '').slice(0, n || 100); }

  // /car-insurance/texas/el-paso/, /texas/el-paso/sr-22-insurance/, /new-mexico/las-cruces/
  function place(p) {
    p = p.replace(/^\/es(?=\/)/, '');
    var m = p.match(/^\/(?:car-insurance\/)?(texas|new-mexico)\/(?:([a-z0-9-]+)\/)?/);
    if (!m) return { state: '', city: '' };
    var city = m[2] || '';
    if (/^(makes|index\.html)$/.test(city)) city = '';
    return { state: m[1], city: city };
  }
  var here = place(path);

  var SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|yandex|startpage)\./;
  var AI = /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/;
  var SOCIAL = /(^|\.)(facebook|instagram|tiktok|x|twitter|linkedin|youtube|nextdoor|whatsapp|t)\.(com|co)$/;
  function firstTouch() {
    var q = new URLSearchParams(location.search), o = { landing: path };
    var host = '';
    try { var r = d.referrer ? new URL(d.referrer) : null; if (r && r.hostname !== location.hostname) host = r.hostname.toLowerCase(); } catch (e) {}
    if (host) o.referrer = host;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) { var v = short(q.get(k)); if (v) o[k] = v; });
    // Which kind of ad click it was — the name of the parameter, never its value.
    // gbraid / wbraid are what Google Ads sends instead of gclid from iPhones.
    ['gclid', 'gbraid', 'wbraid', 'msclkid', 'ttclid', 'fbclid'].some(function (k) { if (q.get(k)) { o.click_id = k; return true; } return false; });
    o.channel = /^(gclid|gbraid|wbraid|msclkid|ttclid)$/.test(o.click_id || '') || /^(cpc|ppc|paid)/i.test(o.utm_medium || '') ? 'paid'
      : o.utm_source || o.utm_medium ? 'campaign'
      : AI.test(host) ? 'ai'
      : SEARCH.test(host) ? 'organic'
      : SOCIAL.test(host) || o.click_id === 'fbclid' ? 'social'
      : host ? 'referral' : 'direct';
    return o;
  }
  var first;
  try { first = JSON.parse(store('sh_first') || 'null'); } catch (e) { first = null; }
  if (!first || !first.landing) { first = firstTouch(); store('sh_first', JSON.stringify(first)); }

  // The page the visitor was on before this one, when it was one of ours.
  var from = '';
  try { var rf = d.referrer ? new URL(d.referrer) : null; if (rf && rf.hostname === location.hostname && rf.pathname !== path) from = rf.pathname; } catch (e) {}

  w.shOrigin = function () {
    var o = {}, k;
    for (k in first) if (Object.prototype.hasOwnProperty.call(first, k)) o[k] = first[k];
    o.page = from || first.landing;
    return o;
  };

  // ------------------------------------------------------- visits from ads ---
  // Each message is whole in itself and numbered: they can arrive in any order.
  var vid = '', adOn = !OPTOUT && !!first.utm_campaign;
  if (adOn) {
    vid = store('sh_visit') || '';
    if (!vid) {
      try { vid = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return (b + 256).toString(16).slice(1); }).join(''); } catch (e) {}
      store('sh_visit', vid);
      // A browser that keeps nothing would be a new visit on every page.
      if (store('sh_visit') !== vid) vid = '';
    }
  }
  function visit(type, more) {
    if (!adOn || !vid) return;
    var n = (+store('sh_visit_n') || 0) + 1;
    if (n > 200) return;
    store('sh_visit_n', String(n));
    var b = { v: vid, n: n, type: type, lang: lang, landing: first.landing, campaign: first.utm_campaign,
      content: first.utm_content || '', source: first.utm_source || '', medium: first.utm_medium || '' };
    for (var k in (more || {})) b[k] = more[k];
    try { fetch('/api/visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).catch(function () {}); } catch (e) {}
  }
  if (!store('sh_visit_n')) visit('view');
  // The form names its screen (quote.html): once per change, never the answers.
  var lastScreen = '';
  w.shScreen = function (step, prod) {
    var k = step + '|' + (prod || '');
    if (!step || k === lastScreen) return;
    lastScreen = k; visit('step', { step: step, product: prod || '' });
  };
  if (w.shScreenNow) w.shScreen(w.shScreenNow[0], w.shScreenNow[1]);
  else if (d.getElementById('rqForm')) w.shScreen('request', '');

  // ------------------------------------------------------------ analytics ---
  var active = !!(GA && LIVE && !OPTOUT);
  w.shEvents = [];
  function gtag() { w.dataLayer.push(arguments); }
  // The address Google receives is rebuilt from a list: campaign tags and ad
  // click ids (which Analytics needs for attribution) and the two parameters
  // that name a product. Anything else a link might ever carry — a name, a
  // policy number, an email typed into a URL by someone — is dropped here, not
  // trusted to never appear. The referrer is cut the same way, and an outside
  // referrer to its origin only.
  var KEEP = /^(utm_(source|medium|campaign|term|content|id)|gclid|gbraid|wbraid|msclkid|type|line)$/;
  function clean(u, outside) {
    try {
      var x = new URL(u, location.href);
      if (outside) return x.origin + '/';
      var q = new URLSearchParams(), any = false;
      x.searchParams.forEach(function (v, k) { if (KEEP.test(k)) { q.append(k, short(v)); any = true; } });
      return x.origin + x.pathname + (any ? '?' + q.toString() : '');
    } catch (e) { return location.origin + location.pathname; }
  }
  w.shPageLocation = function () { return clean(location.href); };
  if (active) {
    var ref = '';
    try { if (d.referrer) { var rr = new URL(d.referrer); ref = clean(d.referrer, rr.hostname !== location.hostname); } } catch (e) {}
    w.dataLayer = w.dataLayer || [];
    gtag('js', new Date());
    gtag('config', GA, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: clean(location.href), page_referrer: ref,
      page_lang: lang, page_state: here.state, page_city: here.city, visit_channel: first.channel
    });
    var s = d.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA);
    d.head.appendChild(s);
  }

  var ALLOWED = { form: 1, product: 1, link_area: 1 };
  w.shTrack = function (name, params, once) {
    if (!/^(quote_start|quote_submit|click_to_call|click_to_text)$/.test(name)) return false;
    if (once) { var key = 'sh_e:' + name + ':' + once; if (store(key)) return false; store(key, '1'); }
    var src = place(from || first.landing);
    var ev = {
      page_lang: lang, page_path: path, page_state: here.state, page_city: here.city,
      visit_channel: first.channel, origin_page: from || first.landing,
      origin_state: src.state, origin_city: src.city
    };
    for (var k in (params || {})) if (ALLOWED[k]) ev[k] = short(params[k], 40);
    w.shEvents.push({ name: name, params: ev });
    if (w.shEvents.length > 50) w.shEvents.shift();
    if (active) gtag('event', name, ev);
    visit({ quote_start: 'start', quote_submit: 'submit', click_to_call: 'call', click_to_text: 'text' }[name], { product: ev.product || '' });
    return true;
  };

  // Calls and texts: every tel: and sms: link on the site, wherever it is —
  // except one marked data-sh-skip (Safe House Cares: a donor calling about a
  // drop-off is not someone asking for insurance, and must not count as one).
  var lastClick = '', lastAt = 0;
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"],a[href^="sms:"]') : null;
    if (!a || a.hasAttribute('data-sh-skip')) return;
    var kind = a.getAttribute('href').slice(0, 4) === 'tel:' ? 'click_to_call' : 'click_to_text';
    var now = Date.now();
    if (kind === lastClick && now - lastAt < 1500) return;   // a double tap is one click
    lastClick = kind; lastAt = now;
    var area = a.closest('footer') ? 'footer' : a.closest('header,nav,#drawer') ? 'header' : 'body';
    w.shTrack(kind, { link_area: area });
  }, true);

  // A form is "started" at the first answer, once per form per visit.
  function product(f) {
    if (f.id === 'rqForm') { var l = d.getElementById('rqLine'); return l ? l.value : ''; }
    var r = f.querySelector('input[name=type]:checked'); return r ? r.value : '';
  }
  function started(e) {
    var f = e.target && e.target.closest ? e.target.closest('#qform,#rqForm') : null;
    if (!f || (e.target.name === 'website')) return;
    w.shTrack('quote_start', { form: f.id === 'rqForm' ? 'request' : 'quote', product: product(f) }, f.id);
  }
  d.addEventListener('change', started, true);
  d.addEventListener('input', started, true);
})();
