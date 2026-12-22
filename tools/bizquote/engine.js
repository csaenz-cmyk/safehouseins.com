/* The business and commercial-vehicle questionnaire on /quote.
 *
 * Source file. tools/genbizquote.py puts it together with the questions
 * (tools/bizquote_data.py) and the words (locales/<lang>/bizquote.json) into
 * assets/quote-biz.<lang>.js. Edit this file and the data, never the asset.
 *
 * quote.html loads the asset when someone picks Business or Commercial
 * vehicle, and talks to it through window.SHBiz:
 *   start({mode, cov, root, onDone, onStep})  draw the first (or saved) screen;
 *               onStep(fraction, step) — step 0 Coverages, 1 Business, 2 Details
 *   back()      one screen back; false when already on the first
 *   toEnd()     reopen the last screen (coming back from the contact step)
 *   payload()   the answers to send, in English, sectioned for the agent
 *   line()      'commercial' for vehicles only, 'business' otherwise
 *   clear()     forget the saved draft (after the request is received)
 *   draft()     the saved draft's date, or null
 *   summary()   [[label, value]] of the main answers, for "Your request"
 *
 * A missing answer never stops the visitor. Continue goes on; at the end the
 * "missing" screen asks once more for whatever was left, and whatever is
 * still blank then travels as `missingAnswers` for the agent to ask. A value
 * that looks wrong (four digits of a ZIP) is pointed out once, and a second
 * Continue lets it through the same way.
 *
 * Nothing here sends anything anywhere. The draft lives in this browser's
 * localStorage only, for 30 days, and never holds the consents.
 */
(function () {
  'use strict';
  var S = window.SHBIZ_SCHEMA, D = window.SHBIZ_T;
  var KEY = 'shq-biz-v1', DAYS = 30;
  var Q = {}, ITEM = {}, PAGE = {};   // id → question; list id → {id → item question}; id → its page
  S.pages.forEach(function (p) {
    p.qs.forEach(function (q) {
      Q[q.id] = q; PAGE[q.id] = p;
      if (q.items) { ITEM[q.id] = {}; q.items.forEach(function (i) { ITEM[q.id][i.id] = i; }); }
    });
  });
  var US = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  var THIS_YEAR = new Date().getFullYear();
  var ES = /^es/i.test(document.documentElement.lang);   // "mil" is a thousand in Spanish only

  // ------------------------------------------------------------- words ---
  function t(k, v) {
    var s = D[k];
    if (s == null) s = k;
    if (v) for (var n in v) s = s.split('{' + n + '}').join(v[n]);
    return s;
  }
  function plain(html) { var d = document.createElement('textarea'); d.innerHTML = html; return d.value; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function slug(v) { return String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x'; }
  function optLabel(group, v) { return t('o.' + group + '.' + slug(v)); }
  function label(id) { return t('q.' + id + '.label'); }
  // A question may carry another label under a condition (alt: [condition, key]).
  function labelOf(q, item) {
    return q.alt && cond(q.alt[0], item) && D['q.' + q.id + '.' + q.alt[1]] ? t('q.' + q.id + '.' + q.alt[1]) : label(q.id);
  }

  // ------------------------------------------------------------- state ---
  var st = { v: 1, mode: 'business', cov: [], a: {}, page: 'start', contact: {}, at: '' };
  var opts = {}, root = null, fromReview = false, saveT = 0;

  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      st.at = new Date().toISOString();
      try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    }, 250);
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!d || d.v !== 1 || !d.at) return null;
      if (Date.now() - Date.parse(d.at) > DAYS * 864e5) { localStorage.removeItem(KEY); return null; }
      return d;
    } catch (e) { return null; }
  }

  // -------------------------------------------------------- conditions ---
  // An answer counts only while its own question does: change "we own the
  // building" to "no fixed place" and what was asked because of it goes too.
  // A condition only looks back at earlier questions (bizquote_data.check()),
  // so this always ends.
  function val(ref, item) {
    if (ref.charAt(0) === '@') return item ? item[ref.slice(1)] : undefined;
    var q = Q[ref];
    return q && !(cond(PAGE[ref].show) && cond(q.show)) ? undefined : st.a[ref];
  }
  // A number as people type it: "$1,500.50" is 1500, not 150050, and "500k" is
  // 500000. Cents never matter to a quote.
  function whole(s, kind) {
    s = String(s).trim();
    var m = kind === 'money' && s.match(/^\$?\s*(\d+(?:[.,]\d+)?)\s*(k|mil|m|mm|million|millon(?:es)?|mill\u00f3n)\.?$/i);
    if (m) return String(Math.round(parseFloat(m[1].replace(',', '.')) * (/^k$/i.test(m[2]) || (/^mil$/i.test(m[2]) && ES) ? 1e3 : 1e6)));
    return s.replace(/\.\d{0,2}$/, '').replace(/[^\d]/g, '');
  }
  function empty(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }
  function cond(c, item) {
    if (!c) return true;
    if (c.all) return c.all.every(function (x) { return cond(x, item); });
    if (c.any) return c.any.some(function (x) { return cond(x, item); });
    if (c.not) return !cond(c.not, item);
    if (c.mode) return st.mode === c.mode;
    if (c.missing) return st.page === 'missing' || missingList().length > 0;
    if (c.cov) return c.cov.some(function (x) { return st.cov.indexOf(x) > -1; });
    if (c.set) return !empty(val(c.set, item));
    var k = Object.keys(c)[0], a = c[k], v = val(a[0], item);
    if (k === 'eq') return v === a[1];
    if (k === 'in') return a[1].indexOf(v) > -1;
    if (k === 'has') return Array.isArray(v) && v.indexOf(a[1]) > -1;
    if (empty(v)) return false;
    var n = parseFloat(v);
    if (k === 'lt') return n < a[1];
    if (k === 'gt') return n > a[1];
    if (k === 'recent') return n >= THIS_YEAR - a[1];
    return false;
  }
  function shown(q, item) { return cond(q.show, item); }

  // Answers worked out from other answers, never asked (bizquote_data.py,
  // DERIVE — the same rules). Recomputed whenever an answer changes.
  var DERIVE = {
    construction: function (a) {
      var w = a.wallsWood, r = a.roofWood, m = a.masonryWalls, c = a.concrete;
      if (w == null) return null;
      if (w === 'Yes') return 'Frame (wood)';
      if (w !== 'No') return 'Not sure';
      if (r == null) return null;
      if (r === 'Yes') return 'Joisted masonry (brick or block walls, wood roof)';
      if (r !== 'No') return 'Not sure';
      if (m == null) return null;
      if (m === 'No') return 'Non-combustible (metal)';
      if (m !== 'Yes') return 'Not sure';
      if (c == null) return null;
      return c === 'Yes' ? 'Fire resistive (concrete)' : c === 'No' ? 'Masonry non-combustible' : 'Not sure';
    }
  };
  function derive() {
    S.pages.forEach(function (p) {
      p.qs.forEach(function (q) {
        if (!q.derive) return;
        // Only from answers still on screen: a hidden answer does not count.
        var a = {};
        p.qs.forEach(function (x) { if (!x.derive && shown(x) && !empty(st.a[x.id])) a[x.id] = st.a[x.id]; });
        var v = DERIVE[q.derive](a);
        if (v) st.a[q.id] = v; else delete st.a[q.id];
      });
    });
  }
  function required(q, item) { return q.req === true || (q.req && typeof q.req === 'object' && cond(q.req, item)); }
  function pages() {
    return S.pages.filter(function (p) { return !p.show || cond(p.show); });
  }
  // What was left blank (or looks wrong) among the questions that matter, over
  // every screen: { p: page, q: question, l: list id, i: item index }. A list
  // item nobody started counts once, as the list.
  function missingList() {
    var out = [];
    S.pages.forEach(function (p) {
      if (!p.qs.length || (p.show && !cond(p.show))) return;
      p.qs.forEach(function (q) {
        if (q.derive || q.auto || !shown(q)) return;
        if (q.kind === 'list') {
          var items = st.a[q.id] || [], min = q.min || 0;
          if (items.length < min) { out.push({ p: p, q: q, l: q.id, whole: true }); return; }
          items.forEach(function (item, ix) {
            if (!Object.keys(item).length) { if (ix < min) out.push({ p: p, q: q, l: q.id, whole: true }); return; }
            q.items.forEach(function (i) {
              if (lacks(i, item[i.id], item)) out.push({ p: p, q: i, l: q.id, i: ix });
            });
          });
          return;
        }
        if (lacks(q, st.a[q.id])) out.push({ p: p, q: q });
      });
    });
    return out;
  }
  // List items nobody filled in go, so "vehicle 2" means the same one on the
  // review, in the request and in what is still missing.
  function compact() {
    for (var l in ITEM) {
      if (!st.a[l]) continue;
      st.a[l] = st.a[l].filter(function (item) { return Q[l].items.some(function (i) { return shown(i, item) && !empty(item[i.id]); }); });
      if (!st.a[l].length) delete st.a[l];
    }
  }
  function lacks(q, v, item) {
    if (q.derive || q.auto || !shown(q, item)) return false;
    return empty(v) ? required(q, item) : !!problem(q, v, item);
  }
  function missLabel(m) {
    return m.l && !m.whole ? label(m.l) + ' ' + (m.i + 1) + ': ' + label(m.q.id) : labelOf(m.q);
  }
  function pageIndex(id) {
    var ps = pages();
    for (var i = 0; i < ps.length; i++) if (ps[i].id === id) return i;
    return -1;
  }

  // ------------------------------------------------------------ fields ---
  var NUMERIC = { money: 1, int: 1, pct: 1, year: 1, zip: 1 };
  function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function plusDays(n) { var d = new Date(Date.now() + n * 864e5); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function money(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function control(q, fid, v, list, ix) {
    var data = ' data-k="' + q.id + '"' + (list ? ' data-l="' + list + '" data-i="' + ix + '"' : '');
    var name = list ? list + '-' + ix + '-' + q.id : q.id;
    var req = '';
    switch (q.kind) {
      case 'textarea':
        return '<textarea id="' + fid + '" rows="3" maxlength="' + (q.max || 1500) + '"' + data + req + '>' + esc(v || '') + '</textarea>';
      case 'select': case 'usstate':
        var list2 = q.kind === 'usstate' ? US : S.options[q.opts];
        return '<select id="' + fid + '"' + data + '><option value="">' + t('ui.choose') + '</option>'
          + list2.map(function (o) {
            return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + (q.kind === 'usstate' ? o : optLabel(q.opts, o)) + '</option>';
          }).join('') + '</select>';
      case 'pills': case 'yn': case 'ynu': case 'checks':
        var group = q.kind === 'yn' ? 'yn' : q.kind === 'ynu' ? 'ynu' : q.opts;
        var multi = q.kind === 'checks', cur = multi ? (v || []) : v;
        return '<div class="pills' + (multi ? ' multi' : '') + '" role="' + (multi ? 'group' : 'radiogroup') + '" aria-labelledby="' + fid + '-l">'
          + S.options[group].map(function (o, n) {
            var on = multi ? cur.indexOf(o) > -1 : cur === o;
            return '<label class="pill"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + esc(name) + '" value="' + esc(o) + '"'
              + (on ? ' checked' : '') + data + (n === 0 ? ' id="' + fid + '"' : '') + '><span>' + optLabel(group, o) + '</span></label>';
          }).join('') + '</div>';
      case 'date':
        var mm = q.past || q.adult ? ' max="' + today() + '"' : q.future ? ' min="' + today() + '" max="' + plusDays(366) + '"' : '';
        return '<input id="' + fid + '" type="date"' + mm + ' value="' + esc(v || '') + '"' + data + '>';
      default:
        var a = { email: ' type="email" inputmode="email" autocomplete="off"', phone: ' type="tel" inputmode="tel" autocomplete="off" placeholder="(915) 000-0000"',
          zip: ' inputmode="numeric" maxlength="5" autocomplete="off" placeholder="79925"', year: ' inputmode="numeric" maxlength="4" autocomplete="off"',
          int: ' inputmode="numeric" maxlength="7" autocomplete="off"', pct: ' inputmode="numeric" maxlength="3" autocomplete="off" placeholder="%"',
          money: ' inputmode="numeric" maxlength="16" autocomplete="off" placeholder="$"' }[q.kind] || ' maxlength="' + (q.max || 120) + '" autocomplete="off"';
        var shownV = q.kind === 'money' && v ? '$' + money(v) : (v || '');
        return '<input id="' + fid + '"' + a + ' value="' + esc(shownV) + '"' + data + '>';
    }
  }

  function field(q, v, list, ix) {
    if (q.derive || q.auto) return '';
    var fid = 'bq-' + (list ? list + '-' + ix + '-' : '') + q.id;
    var hint = D['q.' + q.id + '.hint'] ? '<span class="hint">' + t('q.' + q.id + '.hint') + '</span>' : '';
    var opt = q.req === true || (q.req && typeof q.req === 'object') ? '' : ' <span class="opt2">' + t('ui.optional') + '</span>';
    var group = { pills: 1, yn: 1, ynu: 1, checks: 1 }[q.kind];
    return '<div class="fl bqf" data-w="' + q.id + '"' + (list ? ' data-wl="' + list + '" data-wi="' + ix + '"' : '') + '>'
      + (group ? '<span class="lab" id="' + fid + '-l">' : '<label for="' + fid + '">') + '<span data-lab>' + labelOf(q, list ? (st.a[list] || [])[ix] : null) + '</span>'
      + '<span class="bqopt" data-opt="' + q.id + '">' + opt + '</span>' + (group ? '</span>' : '</label>')
      + control(q, fid, v, list, ix) + hint + '<p class="fe" role="alert"></p></div>';
  }

  function listBlock(q) {
    var items = st.a[q.id] || [];
    // Owners, vehicles, drivers… open with the first one ready to fill in. A
    // screen with only an "add" button reads as nothing to answer.
    if (!items.length && q.min) items = st.a[q.id] = [{}];
    var html = '<div class="bql" data-list="' + q.id + '"><span class="lab">' + label(q.id) + '</span>';
    items.forEach(function (item, ix) {
      html += '<div class="blk" data-item="' + ix + '"><div class="bt"><b>' + t('ui.item', { n: ix + 1 }) + '</b>'
        + (items.length > (q.min || 0) ? '<button type="button" class="rm" data-rm="' + q.id + '" data-ix="' + ix + '">' + t('ui.remove') + '</button>' : '')
        + '</div>' + q.items.map(function (i) { return field(i, item[i.id], q.id, ix); }).join('') + '</div>';
    });
    html += (items.length < (q.max || 10) ? '<button type="button" class="addbtn" data-add="' + q.id + '">' + t('ui.add') + '</button>' : '')
      + '<p class="fe" role="alert" data-lfe="' + q.id + '"></p></div>';
    return html;
  }

  // ------------------------------------------------------------- pages ---
  function head(p) {
    return '<h1 tabindex="-1">' + t('page.' + p.id + '.h') + '</h1><p class="sub">' + t('page.' + p.id + '.sub') + '</p>';
  }
  function navButtons(p) {
    var last = p.id === 'review';
    return '<p class="err bqerr" role="alert"><span></span></p>'
      + (fromReview && !last ? '<button class="btn" type="button" data-bq="review">' + t('ui.toReview') + '</button>'
        : '<button class="btn" type="button" data-bq="next">' + t('ui.continue') + ' <svg class="i"><use href="#ar"/></svg></button>')
      + (p.qs.some(function (q) { return q.req; }) ? '<p class="bqsoft">' + t('ui.softNote') + '</p>' : '')
      + '<p class="note bqsaved"><svg class="i"><use href="#lock"/></svg> ' + t('ui.privacy') + '</p>';
  }

  // "Examples" under each coverage: three everyday cases and what it usually
  // leaves out. Outside the label, so opening it never ticks the coverage.
  function examples(c) {
    if (!D['cov.' + c + '.ex1']) return '';
    var id = 'bqx-' + c, li = '';
    for (var i = 1; D['cov.' + c + '.ex' + i]; i++) li += '<li>' + t('cov.' + c + '.ex' + i) + '</li>';
    return '<button type="button" class="bqinfo" data-bq="info" aria-expanded="false" aria-controls="' + id + '" aria-label="'
      + esc(plain(t('ui.exAria', { name: t('cov.' + c + '.name') }))) + '"><i aria-hidden="true">i</i>' + t('ui.exBtn') + '</button>'
      + '<div class="bqex" id="' + id + '" hidden><b>' + t('ui.exWhen') + '</b><ul>' + li + '</ul>'
      + '<p><b>' + t('ui.exNot') + ':</b> ' + t('cov.' + c + '.not') + '</p><p class="bqexn">' + t('ui.exNote') + '</p></div>';
  }
  // What the plain facts point at, in the order of the coverage list.
  function factCov() {
    var on = {};
    (st.a.facts || []).forEach(function (f) { (S.facts[f] || []).forEach(function (c) { on[c] = 1; }); });
    return S.coverages.filter(function (c) { return on[c]; });
  }
  function names(cs) { return cs.map(function (c) { return t('cov.' + c + '.name'); }).join(' &middot; '); }
  function factsPage() {
    var cur = st.a.facts || [];
    return '<div class="opts bqfacts" role="group" aria-label="' + esc(plain(t('page.facts.h'))) + '">' + S.options.facts.map(function (o) {
      return '<label class="opt ck"><input type="checkbox" name="facts" value="' + esc(o) + '" data-k="facts"' + (cur.indexOf(o) > -1 ? ' checked' : '') + '>'
        + '<span class="tx"><b>' + optLabel('facts', o) + '</b></span><span class="rd"></span></label>';
    }).join('') + '</div><div class="bqtip" id="bqtip" role="status" hidden></div>';
  }
  function coveragePage() {
    var fc = factCov(), ind = (S.suggest[st.a.industry] || []).filter(function (c) { return fc.indexOf(c) < 0; });
    var sug = fc.concat(ind);
    var order = sug.concat(S.coverages.filter(function (c) { return sug.indexOf(c) < 0; })).concat(S.extra);
    return (fc.length ? '<div class="bqtip"><b>' + t('ui.tipH') + '</b><p>' + names(fc) + '</p>'
      + '<button type="button" class="addbtn" data-bq="addsug">' + t(fc.length === 1 ? 'ui.addSug1' : 'ui.addSug', { n: fc.length }) + '</button></div>' : '')
      + '<div class="opts bqcov" role="group" aria-label="' + esc(plain(t('page.coverages.h'))) + '">' + order.map(function (c) {
      var on = st.cov.indexOf(c) > -1, s = sug.indexOf(c) > -1;
      return '<div class="opt ck' + (on ? ' on' : '') + '"><label class="bqcl"><input type="checkbox" name="bqcov" value="' + c + '"' + (on ? ' checked' : '') + '>'
        + '<span class="tx"><b>' + t('cov.' + c + '.name') + '</b><small>' + t('cov.' + c + '.desc') + '</small>'
        + (s ? '<em class="bqsug">' + t(fc.indexOf(c) > -1 ? 'ui.fromFacts' : 'ui.suggested') + '</em>' : '') + '</span><span class="rd"></span></label>' + examples(c) + '</div>';
    }).join('') + '</div>'
      + '<p class="warn bqnote" data-note="bop"><span>' + t('ui.bopNote') + '</span></p>'
      + '<p class="warn bqnote" data-note="advice"><span>' + t('ui.adviceNote') + '</span></p>';
  }

  function fmt(q, v) {
    if (empty(v)) return '';
    if (q.kind === 'money') return '$' + money(v);
    if (q.kind === 'pct') return v + '%';
    if (q.kind === 'checks') return v.map(function (o) { return plain(optLabel(q.opts, o)); }).join(', ');
    if (q.kind === 'yn' || q.kind === 'ynu') return plain(optLabel(q.kind, v));
    if (q.kind === 'select' || q.kind === 'pills') return plain(optLabel(q.opts, v));
    return v;
  }

  // The company's public registration, by its USDOT number (/api/usdot).
  // Nothing is filled in until the visitor says it is theirs, and nothing they
  // typed is written over.
  var dot = null;                 // null | {busy} | {err} | {none} | company
  function dotCard() {
    if (st.a.dotRecord) return '<div class="bqtip ok"><b>' + t('ui.dotDoneH') + '</b><p>' + t('ui.dotDone') + '</p></div>';
    if (!dot) return '';
    if (dot.busy) return '<p class="bqdotmsg"><span class="dot"></span>' + t('ui.dotBusy') + '</p>';
    if (dot.err || dot.none) return '<p class="bqdotmsg">' + t(dot.err ? 'ui.dotErr' : 'ui.dotNone') + '</p>';
    var bits = [[dot.city, dot.state].filter(Boolean).join(', ')];
    if (dot.trucks && dot.trucks !== '0') bits.push(t('ui.dotTrucks', { n: esc(dot.trucks) }));
    if (dot.drivers && dot.drivers !== '0') bits.push(t('ui.dotDrivers', { n: esc(dot.drivers) }));
    return '<div class="bqtip"><small>' + t('ui.dotQ') + '</small><b>' + esc(dot.legalName) + '</b>'
      + (dot.dba ? '<p>' + esc(dot.dba) + '</p>' : '') + '<p>' + bits.filter(Boolean).map(function (x, i) { return i ? x : esc(x); }).join(' &middot; ') + '</p>'
      + '<div class="bqtwo"><button type="button" class="btn" data-bq="dotyes">' + t('ui.dotYes') + '</button>'
      + '<button type="button" class="btn ghost" data-bq="dotno">' + t('ui.dotNo') + '</button></div></div>';
  }
  function dotPage() {
    return field(Q.usdot, st.a.usdot) + '<button type="button" class="addbtn" data-bq="dotgo">' + t('ui.dotGo') + '</button>'
      + '<div id="bqdot" role="status">' + dotCard() + '</div>';
  }
  function dotDraw() { var e = document.getElementById('bqdot'); if (e) e.innerHTML = dotCard(); }
  function dotLook() {
    var n = String(st.a.usdot || '');
    if (!n || (dot && dot.busy)) { var i = document.getElementById('bq-usdot'); if (i) i.focus(); return; }
    delete st.a.dotRecord;
    var mine = dot = { busy: true }; dotDraw();
    fetch('/api/usdot?n=' + encodeURIComponent(n), { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { if (dot === mine) { dot = d && d.found && d.company ? d.company : { none: true }; dotDraw(); } })
      .catch(function () { if (dot === mine) { dot = { err: true }; dotDraw(); } });
  }
  // Another number is another company: what the first one filled in goes with
  // it, unless the visitor has changed it since.
  function dotForget() {
    var f = st.dotFill || {};
    for (var k in f) if (st.a[k] === f[k]) delete st.a[k];
    delete st.dotFill; delete st.a.dotRecord;
  }
  function dotUse() {
    var c = dot, set = function (k, v) { if (v && empty(st.a[k])) { st.a[k] = v; st.dotFill[k] = v; } };
    st.dotFill = {};
    set('legalName', c.legalName); set('dba', c.dba); set('mc', c.mc);
    if ((c.state === 'TX' || c.state === 'NM')) set('state', c.state);
    // The address only when it is in the state being quoted.
    if (c.state === st.a.state && !st.a.street) { set('street', c.street); set('city', c.city); set('zip', c.zip); }
    st.a.dotRecord = [c.legalName, 'USDOT ' + c.usdot, c.active ? 'Active' : 'Not active', [c.city, c.state].filter(Boolean).join(', '),
      c.trucks && c.trucks + ' power units', c.drivers && c.drivers + ' drivers'].filter(Boolean).join(' - ').slice(0, 300);
    dot = null; save(); dotDraw();
  }

  // Everything left blank, once more, screen by screen. The questions that
  // only appear after one of these is answered are drawn too, hidden.
  var ask = null;
  function missingPage() {
    if (!ask) {
      ask = [];
      missingList().forEach(function (m) {
        var g = ask.filter(function (x) { return x.p === m.p; })[0];
        if (!g) ask.push(g = { p: m.p, n: 0, q: {} });
        g.n++;
        if (m.whole) { g.q[m.l] = 'whole'; if (!(st.a[m.l] || []).length) st.a[m.l] = [{}]; }
        else if (m.l) { g.q[m.l] = g.q[m.l] || {}; if (g.q[m.l] !== 'whole') (g.q[m.l][m.i] = g.q[m.l][m.i] || {})[m.q.id] = 1; }
        else g.q[m.q.id] = 1;
      });
    }
    var total = ask.reduce(function (s, g) { return s + g.n; }, 0);
    return ask.map(function (g, gi) {
      var body = '';
      g.p.qs.forEach(function (q) {
        var a = g.q[q.id], later = q.req && !shown(q);
        if (!a && !later) return;
        if (q.kind !== 'list') { body += field(q, st.a[q.id]); return; }
        if (a === 'whole' || !a) { body += '<div class="bqf" data-w="' + q.id + '">' + listBlock(q) + '</div>'; return; }
        Object.keys(a).forEach(function (ix) {
          var item = (st.a[q.id] || [])[ix]; if (!item) return;
          body += '<div class="blk"><div class="bt"><b>' + label(q.id) + ' ' + (+ix + 1) + '</b></div>'
            + q.items.filter(function (i) { return a[ix][i.id] || (i.req && !shown(i, item)); }).map(function (i) { return field(i, item[i.id], q.id, ix); }).join('') + '</div>';
        });
      });
      return '<details class="bqgrp"' + (total <= 8 || gi === 0 ? ' open' : '') + '><summary><b>' + t('page.' + g.p.id + '.h') + '</b><em>' + g.n + '</em></summary>' + body + '</details>';
    }).join('');
  }

  var ICON = { shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', store: 'M4 9l1-5h14l1 5M4 9v11h16V9M10 20v-6h4v6', users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
    brief: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', pin: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', build: 'M5 21V4h14v17M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4', chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
    truck: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', umb: 'M12 3v1M4 12a8 8 0 0 1 16 0zM12 12v7a2 2 0 0 1-4 0', tool: 'M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' };
  var PIC = { start: 'store', facts: 'store', dot: 'truck', business: 'store', owners: 'users', operations: 'brief', location: 'pin', size: 'chart', gl: 'shield', space: 'build', values: 'build', wc: 'users', pl: 'brief', cyber: 'lock',
    autoUse: 'truck', trucking: 'truck', vehicles: 'truck', drivers: 'users', umbrella: 'umb', equipment: 'tool', epli: 'users', history: 'cal', coverages: 'shield' };
  function icon(id) { return '<span class="bqic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + ICON[PIC[id] || 'shield'] + '"/></svg></span>'; }
  function cut(v) { v = String(v); return v.length > 48 ? v.slice(0, 46).replace(/\s+\S*$/, '') + '…' : v; }

  function reviewPage() {
    derive();
    var miss = missingList();
    var html = '<div class="bqtip' + (miss.length ? ' amber' : ' ok') + '"><b>' + (miss.length ? t(miss.length === 1 ? 'ui.missH1' : 'ui.missH', { n: miss.length }) : t('ui.readyH'))
      + '</b><p>' + t(miss.length ? 'ui.missP' : 'ui.readyP') + '</p></div>'
      + '<div class="bqrev"><div class="bqsec"><div class="bqsh">' + icon('coverages') + '<b>' + t('ui.reviewCov') + '</b>'
      + '<button type="button" class="bqedit" data-go="coverages">' + t('ui.edit') + '</button></div><p>'
      + names(st.cov) + '</p></div>';
    pages().forEach(function (p) {
      if (!p.qs.length) return;
      var rows = '', n = 0, brief = [];
      p.qs.forEach(function (q) {
        if (q.auto || !shown(q)) return;
        if (q.kind === 'list') {
          (st.a[q.id] || []).forEach(function (item, ix) {
            var got = q.items.filter(function (i) { return shown(i, item) && !empty(item[i.id]); });
            if (!got.length) return;
            rows += '<tr><th>' + label(q.id) + ' ' + (ix + 1) + '</th><td>' + got.map(function (i) { return esc(plain(label(i.id))) + ': ' + esc(fmt(i, item[i.id])); }).join(' · ') + '</td></tr>';
            n++; brief.push(got.slice(0, q.id === 'commercialVehicles' ? 3 : 2).map(function (i) { return fmt(i, item[i.id]); }).join(' '));
          });
          return;
        }
        var v = fmt(q, st.a[q.id]);
        if (v === '') return;
        n++; rows += '<tr><th>' + labelOf(q) + '</th><td>' + esc(v) + '</td></tr>';
        if (q.kind !== 'yn' && q.kind !== 'ynu') brief.push(v);
      });
      var lack = miss.filter(function (m) { return m.p === p; });
      if (!n && !lack.length) return;       // an optional screen left blank
      html += '<div class="bqsec' + (lack.length ? ' miss' : '') + '"><div class="bqsh">' + icon(p.id) + '<b>' + t('page.' + p.id + '.h') + '</b>'
        + '<button type="button" class="bqedit" data-go="' + p.id + '" aria-label="' + esc(plain(t('ui.edit') + ': ' + t('page.' + p.id + '.h'))) + '">' + t('ui.edit') + '</button></div>'
        + (brief.length ? '<p>' + brief.slice(0, 3).map(function (x) { return esc(cut(x)); }).join(' &middot; ') + '</p>' : '')
        + (lack.length ? '<div class="bqlack"><span><b>' + t('ui.lack') + '</b> ' + lack.slice(0, 4).map(missLabel).join(', ')
          + (lack.length > 4 ? ' ' + t('ui.andMore', { n: lack.length - 4 }) : '') + '</span><button type="button" class="bqadd" data-go="' + p.id + '">' + t('ui.addIt') + '</button></div>' : '')
        + (n ? '<details><summary>' + t(n === 1 ? 'ui.seeAll1' : 'ui.seeAll', { n: n }) + '</summary><table>' + rows + '</table></details>' : '') + '</div>';
    });
    return html + '</div>';
  }

  var pendingDraft = null;
  function draw(focus) {
    var p = S.pages.filter(function (x) { return x.id === st.page; })[0] || S.pages[0];
    var body = '';
    // Redrawn in place (add, remove): the groups stay as the visitor left them.
    var open = focus === false ? [].map.call(root.querySelectorAll('.bqgrp'), function (g) { return g.open; }) : [];
    if (p.id === 'coverages') body = coveragePage();
    else if (p.id === 'review') body = reviewPage();
    else if (p.id === 'facts') body = factsPage();
    else if (p.id === 'dot') body = dotPage();
    else if (p.id === 'missing') body = missingPage();
    else p.qs.forEach(function (q) { body += q.kind === 'list' ? '<div class="bqf" data-w="' + q.id + '">' + listBlock(q) + '</div>' : field(q, st.a[q.id]); });
    root.innerHTML = '<div class="bq" data-page="' + p.id + '">' + (pendingDraft ? resumeCardFor(pendingDraft) : '') + head(p) + body + navButtons(p) + '</div>';
    [].forEach.call(root.querySelectorAll('.bqgrp'), function (g, i) { if (i in open) g.open = open[i]; });
    refresh();
    progress();
    if (focus !== false) {
      var h = root.querySelector('h1');
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      if (h && focus === 'h1') h.focus({ preventScroll: true });
    }
  }
  function resumeCardFor(d) {
    var when = new Date(d.at).toLocaleDateString(document.documentElement.lang || 'en', { day: 'numeric', month: 'long', year: 'numeric' });
    return '<div class="bqres"><b>' + t('ui.resumeH') + '</b><p>' + t('ui.resumeP', { date: esc(when) }) + '</p>'
      + '<div class="bqresb"><button type="button" class="btn" data-bq="resume">' + t('ui.resume') + '</button>'
      + '<button type="button" class="skip" data-bq="restart">' + t('ui.restart') + '</button></div></div>';
  }

  function progress() {
    var ps = pages(), i = pageIndex(st.page);
    if (opts.onStep) opts.onStep((i + 1) / (ps.length + 1), i > -1 ? ps[i].step : 0, st.page);
  }

  // Shows and hides the questions whose condition depends on an answer, and
  // the optional mark of a question that is only sometimes required.
  function refresh() {
    derive();
    [].forEach.call(root.querySelectorAll('[data-w]'), function (w) {
      var id = w.getAttribute('data-w'), l = w.getAttribute('data-wl');
      var q = l ? ITEM[l][id] : Q[id], item = l ? (st.a[l] || [])[+w.getAttribute('data-wi')] : null;
      if (!q) return;
      w.hidden = !shown(q, item);
      if (q.alt) { var lb = w.querySelector('[data-lab]'); if (lb) lb.innerHTML = labelOf(q, item); }
      var o = w.querySelector('[data-opt="' + id + '"]');
      if (o && typeof q.req === 'object' && q.req) o.innerHTML = required(q, item) ? '' : ' <span class="opt2">' + t('ui.optional') + '</span>';
    });
    if (st.page === 'facts') {
      var tip = document.getElementById('bqtip'), fc = factCov();
      [].forEach.call(root.querySelectorAll('.bqfacts .opt'), function (o) { o.classList.toggle('on', o.querySelector('input').checked); });
      if (tip) { tip.hidden = !fc.length; tip.innerHTML = fc.length ? '<b>' + t('ui.tipH') + '</b><p>' + names(fc) + '</p>' : ''; }
    }
    if (st.page === 'coverages') {
      var add = root.querySelector('[data-bq=addsug]');
      if (add) {
        // Some may be ticked already: offer only the ones that are not.
        var fc = factCov(), left = fc.filter(function (c) { return st.cov.indexOf(c) < 0; }).length;
        add.hidden = !left;
        if (left) add.innerHTML = t(left === fc.length ? (left === 1 ? 'ui.addSug1' : 'ui.addSug') : (left === 1 ? 'ui.addLeft1' : 'ui.addLeft'), { n: left });
      }
      [].forEach.call(root.querySelectorAll('.bqcov .opt'), function (o) { o.classList.toggle('on', o.querySelector('input').checked); });
      var bop = root.querySelector('[data-note=bop]'), adv = root.querySelector('[data-note=advice]');
      if (bop) bop.style.display = st.cov.indexOf('bop') > -1 && (st.cov.indexOf('gl') > -1 || st.cov.indexOf('property') > -1) ? 'flex' : 'none';
      if (adv) adv.style.display = st.cov.indexOf('advice') > -1 ? 'flex' : 'none';
    }
  }

  // ------------------------------------------------------------ values ---
  function readInput(el) {
    var id = el.getAttribute('data-k'), l = el.getAttribute('data-l'), ix = +el.getAttribute('data-i');
    var q = l ? ITEM[l][id] : Q[id];
    var target = l ? (st.a[l][ix] = st.a[l][ix] || {}) : st.a;
    var v;
    if (q.kind === 'checks') {
      var box = el.closest('.pills,.bqfacts'), all = [].slice.call(box.querySelectorAll('input'));
      // "None of these" cannot stand next to anything else: picking it clears
      // the rest, and picking anything else clears it.
      if (q.none && el.checked) all.forEach(function (i) { if ((el.value === q.none) !== (i.value === q.none)) i.checked = false; });
      v = all.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
    } else if (el.type === 'radio') {
      v = el.value;
    } else {
      v = el.value.trim();
      if (NUMERIC[q.kind]) v = whole(v, q.kind);
      if (q.kind === 'phone') { v = v.replace(/\D/g, ''); if (v.length === 11 && v[0] === '1') v = v.slice(1); }
      // "USDOT 1234567", as it is painted on the truck, is 1234567.
      if (q.id === 'usdot') { v = v.replace(/\D/g, '').slice(0, 8); if (v !== (st.a.usdot || '')) { dotForget(); dot = null; dotDraw(); } }
      if (q.id === 'vin') v = v.toUpperCase();
    }
    if (empty(v)) delete target[id]; else target[id] = v;
  }

  // --------------------------------------------------------- validation ---
  var EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
  function problem(q, v, item) {
    if (q.derive || q.auto || !shown(q, item) || empty(v)) return '';
    var n = parseFloat(v);
    switch (q.kind) {
      case 'email': return EMAIL.test(v) ? '' : t('err.email');
      case 'phone': return v.length === 10 ? '' : t('err.phone');
      case 'zip': return /^\d{5}$/.test(v) ? '' : t('err.zip');
      case 'pct': return n >= 0 && n <= 100 ? '' : t('err.pct');
      case 'year':
        var max = q.id === 'year' ? THIS_YEAR + 1 : THIS_YEAR, min = q.min || 1800;
        return /^\d{4}$/.test(v) && n >= min && n <= max ? '' : t('err.year', { min: min, max: max });
      case 'int':
        if (!/^\d+$/.test(v)) return t('err.num');
        return (q.min != null && n < q.min) || (q.max != null && n > q.max) ? t('err.range', { min: q.min || 0, max: q.max }) : '';
      case 'money': return /^\d+$/.test(v) ? '' : t('err.num');
      case 'textarea': return q.minlen && v.length < q.minlen ? t('err.short', { n: q.minlen }) : '';
      case 'date':
        if (q.past && v > today()) return t('err.past');
        if (q.future && (v < today() || v > plusDays(366))) return t('err.future');
        if (q.adult) { var b = new Date(v), a = new Date(); a.setFullYear(a.getFullYear() - 16); if (b > a) return t('err.adult'); }
        return '';
      case 'checks': return q.none && v.indexOf(q.none) > -1 && v.length > 1 ? t('err.none', { none: plain(optLabel(q.opts, q.none)) }) : '';
      case 'text': return q.id === 'vin' && !/^[A-HJ-NPR-Z0-9]{17}$/.test(v) ? t('err.vin') : '';
    }
    return '';
  }

  // Only what looks wrong; blank answers wait for the "missing" screen. The
  // second Continue over the same wrong value goes through.
  var nag = '';
  function validate() {
    var bad = [], sig = st.page;
    [].forEach.call(root.querySelectorAll('.bqf[data-w]'), function (w) {
      var id = w.getAttribute('data-w'), l = w.getAttribute('data-wl');
      if (w.closest('[hidden]')) return;    // its own, or the list it belongs to
      if (l) {
        var item = (st.a[l] || [])[+w.getAttribute('data-wi')] || {}, m = problem(ITEM[l][id], item[id], item);
        flag(w, m); if (m) { bad.push(w); sig += '|' + l + id + item[id]; }
        return;
      }
      var q = Q[id]; if (!q) return;
      if (q.kind === 'list') {
        var sum = (st.a[id] || []).reduce(function (s, i) { return s + (parseFloat(i.ownership) || 0); }, 0);
        var msg = id === 'owners' && sum > 100 ? t('err.own') : '', lfe = w.querySelector('[data-lfe]');
        if (lfe) { lfe.textContent = plain(msg); lfe.style.display = msg ? 'block' : 'none'; }
        if (msg) { bad.push(lfe || w); sig += '|own' + sum; }
        return;
      }
      var p = problem(q, st.a[id]);
      flag(w, p); if (p) { bad.push(w); sig += '|' + id + st.a[id]; }
    });
    var pass = !bad.length || sig === nag;
    nag = bad.length ? sig : '';
    var e = root.querySelector('.bqerr');
    if (e) { e.querySelector('span').textContent = pass ? '' : plain(t('err.page')); e.style.display = pass ? 'none' : 'flex'; }
    if (!pass) {
      var g = bad[0].closest('details'); if (g) g.open = true;
      bad[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      var f = bad[0].querySelector('input,select,textarea');
      if (f) try { f.focus({ preventScroll: true }); } catch (x) {}
    }
    return pass;
  }
  function flag(w, msg) {
    if (!w) return;
    var fe = w.querySelector('.fe');
    w.classList.toggle('bad', !!msg);
    if (fe) fe.textContent = plain(msg || '');
    var ctl = w.querySelector('input,select,textarea');
    if (ctl) { if (msg) ctl.setAttribute('aria-invalid', 'true'); else ctl.removeAttribute('aria-invalid'); }
  }

  // ----------------------------------------------------------- moving ---
  function go(id, focus) { pendingDraft = null; st.page = id; ask = null; nag = ''; save(); draw(focus || 'h1'); }
  // Where a saved request opens: the "missing" screen only if something still
  // is, and never a screen that no longer applies.
  function landing() {
    if (st.page === 'missing' && !missingList().length) return 'review';
    return pageIndex(st.page) > -1 ? st.page : 'start';
  }
  function next() {
    if (!validate()) return;
    compact();
    // Nothing ticked is an answer too: an agent helps choose.
    if (st.page === 'coverages' && !st.cov.length) st.cov = ['advice'];
    if (fromReview && st.page !== 'review') { fromReview = false; return go('review'); }
    var ps = pages(), i = pageIndex(st.page);
    if (i < ps.length - 1) return go(ps[i + 1].id);
    fromReview = false;
    if (opts.onDone) opts.onDone();
  }

  function onClick(e) {
    var b = e.target.closest('[data-bq],[data-add],[data-rm],[data-go]');
    if (!b || !root.contains(b)) return;
    var a = b.getAttribute('data-bq');
    if (a === 'next') return next();
    if (a === 'info') {
      var x = document.getElementById(b.getAttribute('aria-controls'));
      x.hidden = !x.hidden; b.setAttribute('aria-expanded', String(!x.hidden)); return;
    }
    if (a === 'review') return next();
    if (a === 'dotgo') return dotLook();
    if (a === 'dotyes') return dotUse();
    if (a === 'dotno') { dot = null; return dotDraw(); }
    if (a === 'addsug') {
      factCov().forEach(function (c) { if (st.cov.indexOf(c) < 0) st.cov.push(c); });
      st.cov.sort(function (x, y) { return S.all.indexOf(x) - S.all.indexOf(y); });
      [].forEach.call(root.querySelectorAll('input[name=bqcov]'), function (i) { i.checked = st.cov.indexOf(i.value) > -1; });
      save(); refresh(); progress(); return;
    }
    if (a === 'resume') { st = pendingDraft; restoreContact(); return go(landing()); }
    if (a === 'restart') { pendingDraft = null; clearTimeout(saveT); try { localStorage.removeItem(KEY); } catch (x) {} return draw(); }
    if (b.hasAttribute('data-go')) { fromReview = true; return go(b.getAttribute('data-go')); }
    var l = b.getAttribute('data-add');
    if (l) { (st.a[l] = st.a[l] || []).push({}); save(); draw(false);
      var blks = root.querySelectorAll('[data-list="' + l + '"] .blk'), last = blks[blks.length - 1];
      if (last) { last.scrollIntoView({ block: 'center', behavior: 'smooth' }); var f = last.querySelector('input,select'); if (f) f.focus({ preventScroll: true }); }
      return; }
    l = b.getAttribute('data-rm');
    if (l) { st.a[l].splice(+b.getAttribute('data-ix'), 1); save(); draw(false); }
  }
  function onChange(e) {
    var el = e.target;
    if (el.name === 'bqcov') {
      st.cov = [].slice.call(root.querySelectorAll('input[name=bqcov]:checked')).map(function (i) { return i.value; });
      // Keep the order of the coverage list, whatever order they were ticked in.
      st.cov.sort(function (x, y) { return S.all.indexOf(x) - S.all.indexOf(y); });
      save(); refresh(); progress(); return;
    }
    if (!el.hasAttribute('data-k')) return;
    readInput(el);
    save(); refresh();
    var w = el.closest('[data-w]');
    if (el.name === 'facts') progress();
    if (w && w.classList.contains('bad')) {
      var l = w.getAttribute('data-wl'), id = w.getAttribute('data-w'), q = l ? ITEM[l][id] : Q[id];
      var item = l ? st.a[l][+w.getAttribute('data-wi')] : null;
      flag(w, problem(q, l ? item[id] : st.a[id], item));
    }
  }
  function onBlur(e) {
    var el = e.target;
    if (!el.hasAttribute || !el.hasAttribute('data-k')) return;
    var l = el.getAttribute('data-l'), id = el.getAttribute('data-k'), q = l ? ITEM[l][id] : Q[id];
    if (q.kind === 'money') { var v = whole(el.value, 'money'); el.value = v ? '$' + money(v) : ''; }
    if (q.kind === 'phone') { var d = el.value.replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1);
      if (d.length === 10) el.value = '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6); }
  }

  // The contact step belongs to quote.html, but a request picked up again
  // should not ask for the name twice. Consents are never saved.
  var CONTACT = ['cfn', 'cln', 'cph', 'cem', 'cnt'];
  function bindContact() {
    CONTACT.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.__bq) { el.__bq = 1; el.addEventListener('input', function () { if (active) { st.contact[id] = el.value; save(); } }); }
    });
  }
  function restoreContact() {
    CONTACT.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.value && st.contact && st.contact[id]) el.value = st.contact[id];
    });
  }

  // ---------------------------------------------------------- payload ---
  function payload() {
    compact(); derive();
    var out = { bizVersion: S.version, coverageCodes: st.cov.slice(),
      coveragesRequested: st.cov.map(function (c) { return S.covEn[c]; }) };
    pages().forEach(function (p) {
      if (!p.section) return;
      p.qs.forEach(function (q) {
        if (!shown(q)) return;
        if (q.kind === 'list') {
          var items = (st.a[q.id] || []).map(function (item) {
            var o = {};
            q.items.forEach(function (i) { if (shown(i, item) && !empty(item[i.id])) o[i.id] = i.kind === 'checks' ? item[i.id].join('; ') : item[i.id]; });
            return o;
          }).filter(function (o) { return Object.keys(o).length; });
          if (items.length) out[q.id] = items;
          return;
        }
        var v = st.a[q.id];
        if (empty(v)) return;
        (out[p.section] = out[p.section] || {})[q.id] = q.kind === 'checks' ? v.join('; ') : v;
      });
    });
    // Ids, not words: the server knows each one's English label.
    var miss = missingList().map(function (m) { return m.whole ? m.l : m.l ? m.l + '#' + (m.i + 1) + '.' + m.q.id : m.q.id; });
    if (miss.length) out.missingAnswers = miss.join(';');
    return out;
  }
  function summary() {
    var a = st.a, rows = [];
    if (st.cov.length) rows.push([t('ui.reviewCov'), st.cov.map(function (c) { return plain(t('cov.' + c + '.name')); }).join(', ')]);
    [['ui.sumName', a.legalName], ['ui.sumKind', a.industry && fmt(Q.industry, a.industry)], ['ui.sumPlace', [a.city, a.state].filter(Boolean).join(', ')],
      ['ui.sumStart', a.effective]].forEach(function (x) { if (x[1]) rows.push([plain(t(x[0])), x[1]]); });
    return rows;
  }

  // ---------------------------------------------------------- public ---
  var active = false, wired = false;
  window.SHBiz = {
    start: function (o) {
      opts = o || {}; root = opts.root; active = true;
      var mode = opts.mode === 'commercial' ? 'commercial' : 'business';
      var cov = (opts.cov || []).map(function (c) { return c === 'trucking' ? 'auto' : c; })
        .filter(function (c) { return S.all.indexOf(c) > -1; });
      if (mode === 'commercial' && cov.indexOf('auto') < 0) cov.unshift('auto');
      var d = load();
      if (opts.resume && d && d.at) {
        // The banner on the first screen of the form: straight back in.
        st = d; st.page = landing(); pendingDraft = null; restoreContact();
      } else if (st.page === 'start' && !st.at) {
        // A fresh start unless this visitor left one unfinished; then offer it.
        st = { v: 1, mode: mode, cov: cov, a: {}, page: 'start', contact: {}, at: '' };
        if ((opts.cov || []).indexOf('trucking') > -1) st.a.autoUse = 'Hauling goods for others for pay (for-hire)';
        pendingDraft = d && d.at ? d : null;
      }
      // Came for a business, went back and picked the commercial vehicle: add
      // it. Only then — this runs on every return to the questions, and a
      // coverage somebody unticked must stay unticked.
      if (mode === 'commercial' && st.mode !== mode && st.cov.indexOf('auto') < 0) st.cov.unshift('auto');
      st.mode = mode;
      if (!wired) {
        wired = true;
        root.addEventListener('click', onClick);
        root.addEventListener('change', onChange);
        root.addEventListener('input', function (e) { if (e.target.matches('input:not([type=radio]):not([type=checkbox]),textarea')) onChange(e); });
        root.addEventListener('focusout', onBlur);
        // Enter in a field moves on, as Continue does. Left alone it would
        // submit the whole form from the middle of the questions.
        root.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('input')) return;
          e.preventDefault(); if (e.target.matches('[data-k]')) onChange(e);
          if (e.target.id === 'bq-usdot' && st.a.usdot && !st.a.dotRecord && !dot) return dotLook();
          next();
        });
      }
      bindContact();
      draw();
    },
    back: function () {
      if (!active) return false;
      if (pendingDraft) pendingDraft = null;
      if (fromReview) { fromReview = false; go('review'); return true; }
      var i = pageIndex(st.page);
      if (i > 0) { go(pages()[i - 1].id); return true; }
      return false;
    },
    toEnd: function () { if (!active) return; st.page = 'review'; draw(); },
    stop: function () { active = false; },
    valid: function () { return st.cov.length > 0 && pageIndex(st.page) === pages().length - 1; },
    payload: payload,
    summary: summary,
    line: function () { return st.cov.length === 1 && st.cov[0] === 'auto' ? 'commercial' : 'business'; },
    coverages: function () { return st.cov.slice(); },
    // A save still waiting would write the draft back after it was forgotten.
    clear: function () { clearTimeout(saveT); dot = ask = null; try { localStorage.removeItem(KEY); } catch (e) {} st = { v: 1, mode: st.mode, cov: [], a: {}, page: 'start', contact: {}, at: '' }; },
    draft: function () { var d = load(); return d && d.at ? { at: d.at, mode: d.mode, cov: d.cov } : null; },
  };
})();
