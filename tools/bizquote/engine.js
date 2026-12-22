/* The business and commercial-vehicle questionnaire on /quote.
 *
 * Source file. tools/genbizquote.py puts it together with the questions
 * (tools/bizquote_data.py) and the words (locales/<lang>/bizquote.json) into
 * assets/quote-biz.<lang>.js. Edit this file and the data, never the asset.
 *
 * quote.html loads the asset when someone picks Business or Commercial
 * vehicle, and talks to it through window.SHBiz:
 *   start({mode, cov, root, onDone, onStep})  draw the first (or saved) screen
 *   back()      one screen back; false when already on the first
 *   toEnd()     reopen the last screen (coming back from the contact step)
 *   payload()   the answers to send, in English, sectioned for the agent
 *   line()      'commercial' for vehicles only, 'business' otherwise
 *   clear()     forget the saved draft (after the request is received)
 *   draft()     the saved draft's date, or null
 *
 * Nothing here sends anything anywhere. The draft lives in this browser's
 * localStorage only, for 30 days, and never holds the consents.
 */
(function () {
  'use strict';
  var S = window.SHBIZ_SCHEMA, D = window.SHBIZ_T;
  var KEY = 'shq-biz-v1', DAYS = 30;
  var Q = {}, ITEM = {};          // id → question; list id → {id → item question}
  S.pages.forEach(function (p) {
    p.qs.forEach(function (q) {
      Q[q.id] = q;
      if (q.items) { ITEM[q.id] = {}; q.items.forEach(function (i) { ITEM[q.id][i.id] = i; }); }
    });
  });
  var US = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
  var THIS_YEAR = new Date().getFullYear();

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
  function val(ref, item) {
    if (ref.charAt(0) === '@') return item ? item[ref.slice(1)] : undefined;
    return st.a[ref];
  }
  function empty(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }
  function cond(c, item) {
    if (!c) return true;
    if (c.all) return c.all.every(function (x) { return cond(x, item); });
    if (c.any) return c.any.some(function (x) { return cond(x, item); });
    if (c.not) return !cond(c.not, item);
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
    if (q.derive) return '';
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
  function coveragePage() {
    var sug = S.suggest[st.a.industry] || [];
    var order = sug.concat(S.coverages.filter(function (c) { return sug.indexOf(c) < 0; })).concat(S.extra);
    return '<div class="opts bqcov" role="group" aria-label="' + esc(plain(t('page.coverages.h'))) + '">' + order.map(function (c) {
      var on = st.cov.indexOf(c) > -1, s = sug.indexOf(c) > -1;
      return '<div class="opt ck' + (on ? ' on' : '') + '"><label class="bqcl"><input type="checkbox" name="bqcov" value="' + c + '"' + (on ? ' checked' : '') + '>'
        + '<span class="tx"><b>' + t('cov.' + c + '.name') + '</b><small>' + t('cov.' + c + '.desc') + '</small>'
        + (s ? '<em class="bqsug">' + t('ui.suggested') + '</em>' : '') + '</span><span class="rd"></span></label>' + examples(c) + '</div>';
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

  function reviewPage() {
    derive();
    var html = '<div class="bqrev"><div class="bqsec"><div class="bqsh"><b>' + t('ui.reviewCov') + '</b>'
      + '<button type="button" class="bqedit" data-go="coverages">' + t('ui.edit') + '</button></div><p>'
      + st.cov.map(function (c) { return t('cov.' + c + '.name'); }).join(' · ') + '</p></div>';
    pages().forEach(function (p) {
      if (p.id === 'review' || p.id === 'coverages') return;
      var rows = '';
      p.qs.forEach(function (q) {
        if (!shown(q)) return;
        if (q.kind === 'list') {
          (st.a[q.id] || []).forEach(function (item, ix) {
            var r = q.items.filter(function (i) { return shown(i, item) && !empty(item[i.id]); })
              .map(function (i) { return esc(plain(label(i.id))) + ': ' + esc(fmt(i, item[i.id])); }).join(' · ');
            if (r) rows += '<tr><th>' + label(q.id) + ' ' + (ix + 1) + '</th><td>' + r + '</td></tr>';
          });
          return;
        }
        var v = fmt(q, st.a[q.id]);
        if (v !== '') rows += '<tr><th>' + labelOf(q) + '</th><td>' + esc(v) + '</td></tr>';
      });
      html += '<div class="bqsec"><div class="bqsh"><b>' + t('page.' + p.id + '.h') + '</b>'
        + '<button type="button" class="bqedit" data-go="' + p.id + '">' + t('ui.edit') + '</button></div>'
        + (rows ? '<table>' + rows + '</table>' : '<p class="meta">' + t('ui.reviewEmpty') + '</p>') + '</div>';
    });
    return html + '</div>';
  }

  var pendingDraft = null;
  function draw(focus) {
    var p = S.pages.filter(function (x) { return x.id === st.page; })[0] || S.pages[0];
    var body = '';
    if (p.id === 'coverages') body = coveragePage();
    else if (p.id === 'review') body = reviewPage();
    else p.qs.forEach(function (q) { body += q.kind === 'list' ? '<div class="bqf" data-w="' + q.id + '">' + listBlock(q) + '</div>' : field(q, st.a[q.id]); });
    root.innerHTML = '<div class="bq" data-page="' + p.id + '">' + (pendingDraft ? resumeCardFor(pendingDraft) : '') + head(p) + body + navButtons(p) + '</div>';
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
    if (opts.onStep) opts.onStep((i + 1) / (ps.length + 1));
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
    if (st.page === 'coverages') {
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
      var box = el.closest('.pills'), all = [].slice.call(box.querySelectorAll('input'));
      // "None of these" cannot stand next to anything else: picking it clears
      // the rest, and picking anything else clears it.
      if (q.none && el.checked) all.forEach(function (i) { if ((el.value === q.none) !== (i.value === q.none)) i.checked = false; });
      v = all.filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
    } else if (el.type === 'radio') {
      v = el.value;
    } else {
      v = el.value.trim();
      if (q.kind === 'money' || q.kind === 'int' || q.kind === 'pct' || q.kind === 'year' || q.kind === 'zip') v = v.replace(/[^\d]/g, '');
      if (q.kind === 'phone') { v = v.replace(/\D/g, ''); if (v.length === 11 && v[0] === '1') v = v.slice(1); }
      if (q.id === 'vin') v = v.toUpperCase();
    }
    if (empty(v)) delete target[id]; else target[id] = v;
  }

  // --------------------------------------------------------- validation ---
  var EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
  function problem(q, v, item) {
    if (q.derive || !shown(q, item)) return '';
    if (empty(v)) return required(q, item) ? (q.kind === 'checks' ? t('err.pickOne') : t('err.req')) : '';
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

  function validate(show) {
    var p = S.pages.filter(function (x) { return x.id === st.page; })[0], bad = [];
    if (!p) return true;
    if (p.id === 'coverages') {
      var ok = st.cov.length > 0;
      if (show) flag(root.querySelector('.bqcov'), ok ? '' : t('err.cov'), true);
      return ok;
    }
    p.qs.forEach(function (q) {
      if (q.kind === 'list') {
        if (!shown(q)) return;
        var items = st.a[q.id] || [];
        var lfe = root.querySelector('[data-lfe="' + q.id + '"]');
        var msg = items.length < (q.min || 0) ? t('err.req') : '';
        if (!msg && q.id === 'owners') {
          var sum = items.reduce(function (s, i) { return s + (parseFloat(i.ownership) || 0); }, 0);
          if (sum > 100) msg = t('err.own');
        }
        if (show && lfe) { lfe.textContent = plain(msg); lfe.style.display = msg ? 'block' : 'none'; }
        if (msg) bad.push(lfe);
        items.forEach(function (item, ix) {
          q.items.forEach(function (i) {
            var m = problem(i, item[i.id], item);
            var w = root.querySelector('[data-w="' + i.id + '"][data-wl="' + q.id + '"][data-wi="' + ix + '"]');
            if (show) flag(w, m);
            if (m) bad.push(w);
          });
        });
        return;
      }
      var m = problem(q, st.a[q.id]);
      var w = root.querySelector('[data-w="' + q.id + '"]:not([data-wl])');
      if (show) flag(w, m);
      if (m) bad.push(w);
    });
    if (show) {
      var e = root.querySelector('.bqerr');
      if (e) { e.querySelector('span').textContent = bad.length ? plain(t('err.page')) : ''; e.style.display = bad.length ? 'flex' : 'none'; }
      if (bad.length && bad[0]) {
        bad[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
        var f = bad[0].querySelector && bad[0].querySelector('input,select,textarea');
        if (f) try { f.focus({ preventScroll: true }); } catch (x) {}
      }
    }
    return !bad.length;
  }
  function flag(w, msg, block) {
    if (!w) return;
    var fe = block ? root.querySelector('.bqerr') : w.querySelector('.fe');
    w.classList.toggle('bad', !!msg);
    if (!block && fe) fe.textContent = plain(msg || '');
    var ctl = w.querySelector('input,select,textarea');
    if (ctl) { if (msg) ctl.setAttribute('aria-invalid', 'true'); else ctl.removeAttribute('aria-invalid'); }
  }

  // ----------------------------------------------------------- moving ---
  function go(id, focus) { st.page = id; save(); draw(focus || 'h1'); }
  function next() {
    if (!validate(true)) return;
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
    if (a === 'review') { if (validate(true)) { fromReview = false; go('review'); } return; }
    if (a === 'resume') { var d = pendingDraft; pendingDraft = null; st = d; restoreContact(); return go(st.page); }
    if (a === 'restart') { pendingDraft = null; try { localStorage.removeItem(KEY); } catch (x) {} return draw(); }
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
    if (q.kind === 'money') { var v = el.value.replace(/[^\d]/g, ''); el.value = v ? '$' + money(v) : ''; }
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
    derive();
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
    return out;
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
        st = d; pendingDraft = null; restoreContact();
      } else if (st.page === 'start' && !st.at) {
        // A fresh start unless this visitor left one unfinished; then offer it.
        st = { v: 1, mode: mode, cov: cov, a: {}, page: 'start', contact: {}, at: '' };
        if ((opts.cov || []).indexOf('trucking') > -1) st.a.autoUse = 'Hauling goods for others for pay (for-hire)';
        pendingDraft = d && d.at ? d : null;
      }
      st.mode = mode;
      if (mode === 'commercial' && st.cov.indexOf('auto') < 0) st.cov.unshift('auto');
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
          e.preventDefault(); if (e.target.matches('[data-k]')) onChange(e); next();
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
    line: function () { return st.cov.length === 1 && st.cov[0] === 'auto' ? 'commercial' : 'business'; },
    coverages: function () { return st.cov.slice(); },
    // A save still waiting would write the draft back after it was forgotten.
    clear: function () { clearTimeout(saveT); try { localStorage.removeItem(KEY); } catch (e) {} st = { v: 1, mode: st.mode, cov: [], a: {}, page: 'start', contact: {}, at: '' }; },
    draft: function () { var d = load(); return d && d.at ? { at: d.at, mode: d.mode, cov: d.cov } : null; },
  };
})();
