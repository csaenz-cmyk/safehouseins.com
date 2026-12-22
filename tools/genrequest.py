#!/usr/bin/env python3
"""Builds request.html (/request, /es/request): the short quote request for the
two lines the quote form does not ask about — Mexico tourist auto and mobile
homes.

Business insurance (general liability, BOP, workers' comp, professional,
property and the rest) and trucking used to be asked here too. Since December
2026 they are coverages of the business questionnaire on /quote
(tools/bizquote_data.py), trucking under Commercial vehicle. An old link to one
of them — request.html?line=gl, a bookmark, a page cached before the change —
is sent there with that coverage ticked (MOVED, below); the server still
accepts those line names from a page cached before the change.

It is a request, not a quote. Nothing on the page shows or promises a price,
because nothing behind it rates anything: these policies are quoted by an
agent, company by company. The page says so above the form and again after
it is sent.

It posts to the same /api/quote-request the quote form uses
(server/quote-request.js), so a request is checked, saved, announced to the
agency and confirmed to the customer exactly like any other, with the consent
wording recorded as shown. The consent texts are the quote form's own keys —
one wording, in one place. The line names are server/lines.js REQUEST_LINES;
those requests are not copied to the AMS (that file says why).

A landing page opens it with its line chosen: request.html?line=mexico.

The answers travel in form.request, each a plain value, in English in both
languages — only the labels are translated, as on the quote form — so an agent
reads the same words whichever language the visitor used.

Words: locales/<lang>/request.json. The page is noindex, like the quote form:
it is a tool, not a page to land on from a search.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json
import shell, i18n, nap

LINES = ('mexico', 'mobilehome')
# Lines that moved to /quote, and where each one opens there.
MOVED = {'gl': 'business&cov=gl', 'bop': 'business&cov=bop', 'wc': 'business&cov=wc',
         'pl': 'business&cov=pl', 'property': 'business&cov=property',
         'trucking': 'commercial&cov=trucking'}

# Option values, as they are sent. The labels are request.o.<group>.<n>.
OPTIONS = {
    'destination': ('Juarez or the border zone', 'Farther into Mexico'),
    'mexCoverage': ('Liability only', 'Liability plus damage and theft', 'Not sure'),
    'sits': ('In a park', 'On own land'),
    'homeUse': ('Owner lives in it', 'Rented out', 'Seasonal or second home'),
    'financed': ('Paid off', 'Financed'),
    'needBy': ('As soon as possible', 'This month', 'Just comparing'),
    'state': ('TX', 'NM'),
}

# (field, kind, required). A kind that is a key of OPTIONS is a select of it.
FIELDS = {
    'mexico': [('startDate', 'date', True), ('endDate', 'date', True), ('vehicle', 'text', True),
               ('destination', 'destination', True), ('mexCoverage', 'mexCoverage', False)],
    'mobilehome': [('homeYear', 'year', True), ('sits', 'sits', True), ('homeUse', 'homeUse', False),
                   ('financed', 'financed', False)],
}
HINTS = ('vehicle',)

ICON_SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ICON_CALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>'


def select(fid, name, group, required):
    opts = ''.join('<option value="%s">[[request.o.%s.%d]]</option>' % (i18n.attr(v), group, n)
                   for n, v in enumerate(OPTIONS[group]))
    return ('<select id="%s" name="%s"%s><option value="">[[request.form.pick]]</option>%s</select>'
            % (fid, name, ' required' if required else '', opts))


def field(prefix, name, kind, required):
    fid = prefix + name
    opt = '' if required else ' <span class="opt">[[request.form.opt]]</span>'
    if kind in OPTIONS:
        control = select(fid, name, kind, required)
    else:
        extra = {'date': ' type="date"',
                 'year': ' inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off"',
                 'text': ' maxlength="120" autocomplete="%s"' % ('organization' if name == 'businessName' else 'off')}[kind]
        control = '<input id="%s" name="%s"%s%s>' % (fid, name, extra, ' required' if required else '')
    hint = '<span class="hint">[[request.f.%sHint]]</span>' % name if name in HINTS else ''
    return ('      <div class="fl q"><label for="%s">[[request.f.%s]]%s</label>%s%s<p class="fe"></p></div>\n'
            % (fid, name, opt, control, hint))


def group(line):
    return ('    <div class="rq-line" data-line="%s" hidden>\n' % line
            + ''.join(field(line + '-', n, k, r) for n, k, r in FIELDS[line])
            + '    </div>\n')


def body():
    lines = ''.join('<option value="%s">[[request.lines.%s]]</option>' % (l, l) for l in LINES)
    return """
<header class="pg rq-hero"><div class="wrap">
  <span class="kick">[[request.hero.kick]]</span>
  <h1>[[request.hero.h1]]</h1>
  <p>[[request.hero.lede]]</p>
</div></header>

<section class="blk rq-blk"><div class="wrap rq-grid">
  <div class="rq-card" id="rqCard">
    <form id="rqForm" novalidate>
      <div class="fl q"><label for="rqLine">[[request.form.line]]</label>
        <select id="rqLine" name="line" required><option value="">[[request.form.pick]]</option>""" + lines + """</select><p class="fe"></p>
        <span class="hint">[[request.form.bizNote]]</span></div>

    <div id="rqRest" hidden>
      <h2 class="rq-h">[[request.form.about]]</h2>
""" + ''.join(group(l) for l in LINES) + """      <div class="g2">
""" + field('rq-', 'zip', 'text', True).replace(' maxlength="120" autocomplete="off"', ' inputmode="numeric" maxlength="5" autocomplete="postal-code"') \
    + field('rq-', 'state', 'state', True) + """      </div>
""" + field('rq-', 'needBy', 'needBy', False) + """      <div class="fl q"><label for="rq-notes">[[request.f.notes]] <span class="opt">[[request.form.opt]]</span></label>
        <textarea id="rq-notes" name="notes" maxlength="1500" placeholder="[[request.f.notesPh|a]]"></textarea></div>

      <h2 class="rq-h">[[request.form.contact]]</h2>
      <div class="g2">
        <div class="fl q"><label for="rq-firstName">[[request.f.firstName]]</label><input id="rq-firstName" name="firstName" autocomplete="given-name" maxlength="60" required><p class="fe"></p></div>
        <div class="fl q"><label for="rq-lastName">[[request.f.lastName]]</label><input id="rq-lastName" name="lastName" autocomplete="family-name" maxlength="60" required><p class="fe"></p></div>
        <div class="fl q"><label for="rq-phone">[[request.f.phone]]</label><input id="rq-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(915) 000-0000" maxlength="20" required><p class="fe"></p></div>
        <div class="fl q"><label for="rq-email">[[request.f.email]]</label><input id="rq-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" required><p class="fe"></p></div>
      </div>

      <!-- The same three consents as the quote form, in the same words
           (locales/*/quote.json), each on its own: the text-message consent
           and the promotions consent start unchecked and are never required. -->
      <label class="consent" for="rqSms"><input type="checkbox" id="rqSms" name="smsConsent" value="yes">
        <span class="tx"><span id="rqSmsTx">[[quote.js.smsConsentText]]</span> [[quote.contact.smsLinks]]</span></label>
      <p class="consent-note">[[request.form.smsNote]]</p>
      <label class="consent" for="rqMkt"><input type="checkbox" id="rqMkt" name="marketingConsent" value="yes">
        <span class="tx"><span id="rqMktTx">[[quote.contact.mktLabel]]</span> [[quote.contact.smsLinks]]</span></label>
      <p class="consent-note">[[request.form.mktNote]]</p>
      <p class="reqnotice" id="rqNotice">[[quote.contact.notice]]</p>

      <div class="hp" aria-hidden="true"><label for="rqWeb">Website</label><input id="rqWeb" name="website" tabindex="-1" autocomplete="off"></div>
      <div id="tsBox"></div>
      <p class="err" id="rqErr" role="alert"></p>
      <button class="btn rq-send" id="rqSend" type="submit"><span id="rqSendTx">[[request.form.submit]]</span>""" + ICON_SEND + """</button>
      <p class="fine">[[request.form.fine]]</p>
    </div>
    </form>

    <div class="done" id="rqDone" hidden>
      <div class="tick" aria-hidden="true">&#10003;</div>
      <h2 tabindex="-1" id="rqDoneH">[[request.js.doneH]]</h2>
      <p>[[request.js.doneP]]</p>
      <p class="ref">[[request.js.doneRef]] <b id="rqDoneId"></b></p>
      <p id="rqDoneMail" hidden>[[request.js.doneMail]]</p>
      <button class="btn ghost" id="rqAgain" type="button">[[request.js.again]]</button>
    </div>
  </div>

  <aside class="rq-side">
    <h2>[[request.side.h]]</h2>
    <ol><li>[[request.side.i1]]</li><li>[[request.side.i2]]</li><li>[[request.side.i3]]</li></ol>
    <div class="rq-call">
      <h2>[[request.side.callH]]</h2>
      <p>[[request.side.callP]]</p>
      <a class="btn" href=\"""" + nap.tel_link('call') + """\">""" + ICON_CALL + i18n.t('request.side.callBtn', call=nap.CALL) + """</a>
      <a class="btn ghost" href=\"""" + nap.tel_link('text') + """\">""" + i18n.t('request.side.textBtn', text=nap.TEXT) + """</a>
    </div>
  </aside>
</div></section>

<style>
  .rq-blk{padding-top:36px}
  .rq-grid{display:grid;gap:22px}
  @media(min-width:960px){ .rq-grid{grid-template-columns:minmax(0,1fr) 340px;align-items:start;gap:22px 34px} }
  .rq-card{background:#fff;border:1.5px solid var(--line);border-radius:24px;padding:8px 18px 22px;
      box-shadow:0 1px 2px rgba(10,33,72,.05),0 22px 48px -28px rgba(10,33,72,.35)}
  @media(min-width:640px){ .rq-card{padding:14px 32px 28px} }
  section.blk .rq-h{font-size:19px;letter-spacing:-.01em;margin-top:30px;padding-top:22px;border-top:1.5px solid var(--line)}
  .rq-side h2{font-size:19px;letter-spacing:-.01em}
  section.blk .rq-side ol{margin:12px 0 0;padding-left:20px}
  section.blk .rq-side li{margin:9px 0;font-size:15px;font-weight:600;color:#25344b;padding-left:4px}
  .rq-call{margin-top:24px;background:var(--ice);border:1.5px solid var(--ice2);border-radius:20px;padding:18px}
  section.blk .rq-call p{font-size:14.5px;margin-top:6px;color:#33415A}
  .rq-call .btn{margin-top:12px;width:100%;gap:9px;justify-content:center}
  .rq-call .btn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}
  .g2{display:grid;gap:0 14px}
  @media(min-width:640px){ .g2{grid-template-columns:1fr 1fr} }
  .fl{margin-top:18px}
  .fl label{display:block;font-size:14.5px;font-weight:800;color:var(--ink);margin-bottom:9px;line-height:1.4}
  .fl .opt{font-weight:700;color:var(--muted)}
  .fl .hint{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin-top:7px}
  .fl input,.fl textarea,.fl select{width:100%;font:inherit;font-size:16px;color:var(--ink);background:#fff;
      border:1.5px solid var(--line);border-radius:14px;padding:13px 15px;outline:none;transition:.18s;min-height:50px}
  .fl select{appearance:none;-webkit-appearance:none;padding-right:42px;
      background:#fff url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231666ED' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>") right 14px center/18px no-repeat}
  .fl textarea{resize:vertical;min-height:96px}
  .fl input:focus,.fl textarea:focus,.fl select:focus{border-color:var(--blue);box-shadow:0 0 0 4px rgba(22,102,237,.13)}
  .q.bad input,.q.bad select{border-color:#C2410C}
  .rq-card .fe{display:none;font-size:13px;color:#C2410C;font-weight:800;margin-top:7px}
  .rq-card .q.bad .fe{display:block}
  .q.bad .hint{display:none}
  .consent{display:flex;gap:12px;align-items:flex-start;margin-top:22px;cursor:pointer}
  .consent input{flex:0 0 22px;width:22px;height:22px;margin:2px 0 0;accent-color:var(--blue)}
  .consent .tx{font-size:13.5px;line-height:1.55;color:#33415A;font-weight:600}
  .rq-card .consent-note{font-size:12.5px;color:var(--muted);font-weight:600;margin:6px 0 0 34px}
  .rq-card .reqnotice{font-size:12.5px;line-height:1.6;color:#5d6d87;font-weight:600;margin-top:20px;
      background:var(--ice);border-radius:14px;padding:13px 15px}
  .rq-card a{color:var(--blue);font-weight:700;text-decoration:underline;text-underline-offset:2px}
  .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
  .rq-card .err{display:none;font-size:14px;color:#C2410C;font-weight:800;margin-top:16px}
  .rq-card .err.on{display:block}
  .rq-send{width:100%;margin-top:20px;min-height:54px;gap:10px}
  .rq-send svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
  .rq-send[disabled]{opacity:.75;cursor:progress}
  @media(min-width:640px){ .rq-send{width:auto;min-width:240px} }
  .rq-card .fine{font-size:12.5px;color:var(--muted);font-weight:600;margin-top:16px;line-height:1.6}
  .rq-card [hidden],.rq-card .rq-line[hidden]{display:none!important}
  .done{text-align:center;padding:26px 4px 8px}
  .done .tick{display:grid;place-items:center;width:60px;height:60px;border-radius:99px;background:var(--grad);color:#fff;font-size:28px;margin:0 auto 16px}
  .done h2{font-size:23px;outline:none;color:var(--navy)}
  .rq-card .done p{font-size:15.5px;color:var(--muted);font-weight:600;margin-top:10px;line-height:1.6}
  .done .ref b{color:var(--navy);white-space:nowrap}
  .done .btn{margin-top:18px}
</style>
[[I18N_JS]]
<script>
[[I18N_T]]
(function(){
  // Business coverages and trucking are asked on /quote now.
  var MOVED=""" + json.dumps(MOVED) + """;
  var was=new URLSearchParams(location.search).get('line');
  // The campaign's tags go along, or the ad that paid for the visit gets no credit.
  if(was&&MOVED[was]){ var rest=new URLSearchParams(location.search); rest.delete('line'); rest.delete('type'); rest.delete('cov');
    rest=rest.toString(); location.replace('quote.html?type='+MOVED[was]+(rest?'&'+rest:'')); return; }
  var API='/api/quote-request', LANG=/^es/i.test(document.documentElement.lang)?'es':'en', CALL='""" + nap.CALL + """';
  var NOTICE_V='[[quote.js.noticeVersion]]', MKT_V='[[quote.js.marketingVersion]]';
  var LINES=""" + repr(list(LINES)).replace("'", '"') + """;
  function $(id){ return document.getElementById(id); }
  var form=$('rqForm'), line=$('rqLine'), rest=$('rqRest'), send=$('rqSend'), busy=false, key=null;
  // Declared before pick(): a page opened with ?line= starts Turnstile at once.
  var TS={state:'idle',id:null,token:null,wait:[]};
  function newKey(){ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID();
    var a=new Uint8Array(16); crypto.getRandomValues(a); return [].map.call(a,function(b){ return ('0'+b.toString(16)).slice(-2); }).join(''); }
  function shown(id){ return $(id).textContent.replace(/\\s+/g,' ').trim(); }
  function groupOf(l){ return form.querySelector('.rq-line[data-line="'+l+'"]'); }
  function pick(l){
    [].forEach.call(form.querySelectorAll('.rq-line'),function(g){ g.hidden=g.getAttribute('data-line')!==l; });
    rest.hidden=!l; if(l) tsInit();
  }
  line.addEventListener('change',function(){ pick(line.value); });
  // A landing page opens the form with its line already chosen.
  var want=new URLSearchParams(location.search).get('line');
  if(want&&LINES.indexOf(want)>=0){ line.value=want; }
  pick(line.value);
  form.addEventListener('input',function(){ key=null; });
  form.addEventListener('change',function(){ key=null; });

  function mark(el,msg){ var q=el.closest('.q'); if(!q) return; q.classList.toggle('bad',!!msg);
    var fe=q.querySelector('.fe'); if(fe) fe.textContent=msg||''; el.setAttribute('aria-invalid',msg?'true':'false'); }
  // Ten digits, or a number in Mexico with its 52 (server/phone.js).
  function phoneOk(s){ var d=String(s).replace(/(?:ext|x|#).*$/i,'').replace(/\\D/g,''); if(d.length===11&&d[0]==='1') d=d.slice(1); return /^(\\d{10}|521?\\d{10})$/.test(d); }
  function fields(){
    var g=groupOf(line.value), a=[line];
    if(g) a=a.concat([].slice.call(g.querySelectorAll('input,select')));
    return a.concat(['rq-zip','rq-state','rq-needBy','rq-firstName','rq-lastName','rq-phone','rq-email'].map($));
  }
  function today(){ var d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
  [].forEach.call(form.querySelectorAll('input[type=date]'),function(i){ i.min=today(); });
  function check(){
    var first=null;
    fields().forEach(function(el){
      var v=el.value.trim(), msg='';
      if(el.required&&!v) msg=T('req');
      else if(el.id==='rq-zip'&&!/^\\d{5}$/.test(v)) msg=T('zip');
      else if(el.id==='rq-phone'&&!phoneOk(v)) msg=T('phone');
      else if(el.id==='rq-email'&&!/^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i.test(v)) msg=T('email');
      else if(el.name==='homeYear'&&v&&!/^(19|20)\\d\\d$/.test(v)) msg=T('req');
      else if(el.name==='startDate'&&v&&v<today()) msg=T('datePast');
      else if(el.name==='endDate'&&v){ var s=$('mexico-startDate').value; if(s&&v<s) msg=T('dates'); }
      mark(el,msg); if(msg&&!first) first=el;
    });
    if(first) first.focus();
    return !first;
  }
  // A mark goes away as the answer is typed or chosen — not when the field loses
  // focus: that moved the page under a click on Send, and the click missed.
  function unmark(e){ var q=e.target.closest&&e.target.closest('.q.bad'); if(q&&e.target.value.trim()) mark(e.target,''); }
  form.addEventListener('input',unmark); form.addEventListener('change',unmark);

  function tsFlush(){ var w=TS.wait; TS.wait=[]; w.forEach(function(f){ f(TS.token); }); }
  function tsInit(){
    if(TS.state!=='idle') return; TS.state='loading';
    fetch(API,{headers:{Accept:'application/json'}}).then(function(r){ return r.json(); }).then(function(d){
      if(!d||!d.turnstileSiteKey){ TS.state='off'; tsFlush(); return; }
      window.__shTs=function(){ TS.id=turnstile.render('#tsBox',{sitekey:d.turnstileSiteKey,appearance:'interaction-only',language:LANG,
        callback:function(t){ TS.token=t; TS.state='ready'; tsFlush(); },
        'expired-callback':function(){ TS.token=null; },'error-callback':function(){ TS.state='failed'; tsFlush(); }}); };
      var sc=document.createElement('script'); sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__shTs';
      sc.async=true; sc.onerror=function(){ TS.state='failed'; tsFlush(); }; document.head.appendChild(sc);
    }).catch(function(){ TS.state='off'; tsFlush(); });
  }
  function tsToken(){ return new Promise(function(ok){
    if(TS.token||TS.state==='off'||TS.state==='failed') return ok(TS.token);
    TS.wait.push(ok); if(TS.state==='idle') tsInit(); setTimeout(function(){ ok(TS.token); },15000); }); }
  function tsSpent(){ TS.token=null; if(TS.id!=null&&window.turnstile){ try{ turnstile.reset(TS.id); }catch(e){} } }

  function fail(code){
    var e=$('rqErr'); e.textContent=T(code==='rate'?'rate':'fail',{call:CALL}); e.classList.add('on');
    busy=false; send.disabled=false; send.removeAttribute('aria-busy'); $('rqSendTx').textContent=SUBMIT;
  }
  var SUBMIT=$('rqSendTx').textContent;
  form.addEventListener('submit',function(ev){
    ev.preventDefault(); if(busy) return;
    $('rqErr').classList.remove('on');
    if(!check()) return;
    busy=true; send.disabled=true; send.setAttribute('aria-busy','true'); $('rqSendTx').textContent=T('sending');
    if(!key) key=newKey();
    var req={}, g=groupOf(line.value);
    [].forEach.call(g.querySelectorAll('input,select'),function(el){ var v=el.value.trim(); if(v) req[el.name]=v; });
    req.zip=$('rq-zip').value.trim(); req.state=$('rq-state').value; if($('rq-needBy').value) req.needBy=$('rq-needBy').value;
    var c={firstName:$('rq-firstName').value.trim(),lastName:$('rq-lastName').value.trim(),phone:$('rq-phone').value.trim(),email:$('rq-email').value.trim()};
    var body={v:1,idemKey:key,line:line.value,lang:LANG,website:$('rqWeb').value,contact:c,
      form:{firstName:c.firstName,lastName:c.lastName,phone:c.phone,email:c.email,zip:req.zip,state:req.state,request:req,
        notes:$('rq-notes').value.trim(),preferredLanguage:LANG,source:'request-form',submittedAt:new Date().toISOString()},
      consents:{notice:{text:shown('rqNotice'),version:NOTICE_V},
        sms:{accepted:$('rqSms').checked,text:shown('rqSmsTx')},
        marketing:{accepted:$('rqMkt').checked,text:shown('rqMktTx'),version:MKT_V}}};
    // Where the visit came from (assets/sh-track.js): the page, never the person.
    if(window.shOrigin){ try{ body.origin=window.shOrigin(); }catch(e){} }
    tsToken().then(function(tok){
      if(tok) body.turnstile=tok;
      var ctrl=new AbortController(), t=setTimeout(function(){ ctrl.abort(); },25000);
      return fetch(API,{method:'POST',signal:ctrl.signal,headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)})
        .then(function(r){ clearTimeout(t); return r.json().catch(function(){ return {}; }).then(function(d){
          if(r.ok&&d&&d.ok&&d.id) return d; throw {code:(d&&d.error)||('http'+r.status)}; }); },
          function(){ clearTimeout(t); throw {code:'network'}; });
    }).then(function(d){
      tsSpent(); busy=false;
      $('rqDoneId').textContent=d.id; $('rqDoneMail').hidden=!d.confirmation;
      if(window.shTrack){ try{ window.shTrack('quote_submit',{form:'request',product:body.line},d.id); }catch(e){} }
      form.hidden=true; $('rqDone').hidden=false; $('rqDoneH').focus();
      $('rqCard').scrollIntoView({block:'start'});
    }).catch(function(e){ tsSpent(); fail(e&&e.code); });
  });
  $('rqAgain').addEventListener('click',function(){
    key=null; form.reset(); pick(''); form.hidden=false; $('rqDone').hidden=true;
    send.disabled=false; send.removeAttribute('aria-busy'); $('rqSendTx').textContent=SUBMIT; line.focus();
  });
  addEventListener('beforeunload',function(e){ if(busy){ e.preventDefault(); e.returnValue=''; } });
})();
</script>
"""


if __name__ == '__main__':
    for code in i18n.targets():
        with i18n.language(code):
            page = i18n.render(body().replace('[[I18N_JS]]', i18n.js_dict('request.js'))
                                     .replace('[[I18N_T]]', i18n.JS_T))
            out = (shell.head(i18n.t('request.meta.title'), i18n.t('request.meta.desc'),
                              canonical='https://www.safehouseins.com/request', up='', link='request.html')
                   .replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"', 1)
                   + page + shell.footer())
            path = i18n.write('request.html', out)
            print(os.path.relpath(path, i18n.ROOT), len(out), 'bytes')
