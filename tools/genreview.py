#!/usr/bin/env python3
"""Builds review.html (/review, /es/review): the link the agency sends its
customers to ask how they were served.

Two big choices, Good or Bad. Good opens a window with five stars and an
optional comment; Bad asks what happened, how many stars the service gets,
and whether they want a call. Both post to the site's own /api/feedback
(server/feedback.js) and stay PRIVATE: they reach the agency's panel
(Reseñas) and, for a bad one, a notice to contact@.

After the answer, EVERY customer is offered the agency's Google review link
(GOOGLE_REVIEW) — the happy and the unhappy alike, on the thank-you screen,
with their comment copied so they can paste it. Every customer: showing a
public review link only to the satisfied (after "Good", or only at 5 stars)
is "review gating", which Google's rules forbid, so the link must never depend
on the answer. Only its emphasis does. Nothing is ever posted for anyone — the
customer writes the review on Google themselves. No Yelp: Yelp forbids asking
for reviews at all. What is typed here stays private in the panel.

A link may carry ?a=<agent card slug> so the panel shows whose customer it
was. Words: locales/<lang>/review.json. noindex: a page sent to customers, not
something to find in a search.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shell, i18n

# The agency's own "write a review" link, from its Google Business Profile
# (Ask for reviews). Shown to every customer after their answer.
GOOGLE_REVIEW = 'https://g.page/r/CfKocJEDz-KHEAE/review'

ICON_G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.8 0-5.3-1.9-6.1-4.5H2.3v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.9 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.3a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.1 1.6l3.1-3.1A11 11 0 0 0 2.3 7.1l3.6 2.8C6.7 7.3 9.2 5.4 12 5.4z"/></svg>'
ICON_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3z"/><path d="M7 10l4.2-7.3a1.9 1.9 0 0 1 3.5 1.3L14 9h5.4a2 2 0 0 1 2 2.3l-1.3 8A2 2 0 0 1 18.1 21H7"/></svg>'
ICON_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 14V3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3z"/><path d="M17 14l-4.2 7.3a1.9 1.9 0 0 1-3.5-1.3L10 15H4.6a2 2 0 0 1-2-2.3l1.3-8A2 2 0 0 1 5.9 3H17"/></svg>'
ICON_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>'
ICON_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>'


def stars(group):
    """Five radio buttons drawn as stars. Native radios, so the keyboard and a
    screen reader work without anything extra."""
    out = []
    for n in range(1, 6):
        out.append('<label class="st"><input type="radio" name="' + group + '" value="' + str(n) + '">'
                   + ICON_STAR + '<span class="vh">[[review.form.star' + str(n) + ']]</span></label>')
    return '<div class="stars" data-group="' + group + '">' + ''.join(out) + '</div>'


BODY = """
<header class="pg rv-hero"><div class="wrap">
  <span class="kick">""" + ICON_LOCK + """[[review.hero.kick]]</span>
  <h1>[[review.hero.h1]]</h1>
  <p>[[review.hero.lede]]</p>
</div></header>

<section class="blk rv-blk"><div class="wrap">
  <div class="rv-card" id="rvCard">
    <div id="rvPick">
      <h2>[[review.pick.h]]</h2>
      <div class="rv-two">
        <button type="button" class="rv-opt good" id="rvGood">""" + ICON_UP + """<b>[[review.pick.good]]</b><small>[[review.pick.goodS]]</small></button>
        <button type="button" class="rv-opt bad" id="rvBad">""" + ICON_DOWN + """<b>[[review.pick.bad]]</b><small>[[review.pick.badS]]</small></button>
      </div>
    </div>

    <form id="rvBadForm" novalidate hidden>
      <button type="button" class="rv-back" data-back>&larr; [[review.form.back]]</button>
      <h2 tabindex="-1">[[review.bad.h]]</h2>
      <p class="rv-sub">[[review.bad.p]]</p>
      <div class="fl q" data-q="bcomment"><label for="bcomment">[[review.bad.what]]</label>
        <textarea id="bcomment" maxlength="2000" placeholder="[[review.bad.whatPh|a]]"></textarea><p class="fe">[[review.bad.whatErr]]</p></div>
      <fieldset class="fl q" data-q="bstars"><legend>[[review.bad.stars]]</legend>""" + stars('bstars') + """<p class="fe">[[review.form.starsErr]]</p></fieldset>
      <div class="g2">
        <div class="fl"><label for="bname">[[review.form.name]] <span class="opt">[[review.form.opt]]</span></label>
          <input id="bname" autocomplete="name" maxlength="120"></div>
        <div class="fl q" data-q="bphone"><label for="bphone">[[review.form.phone]] <span class="opt">[[review.form.opt]]</span></label>
          <input id="bphone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(915) 000-0000" maxlength="20"><p class="fe">[[review.form.phoneErr]]</p></div>
      </div>
      <label class="chk"><input type="checkbox" id="bcall"><span>[[review.bad.call]]</span></label>
      <div class="hp" aria-hidden="true"><label for="rweb1">Website</label><input id="rweb1" tabindex="-1" autocomplete="off"></div>
      <p class="err" role="alert"></p>
      <button class="btn rv-send" type="submit">[[review.form.send]]</button>
      <p class="fine">[[review.form.fine]]</p>
    </form>

    <div class="done" id="rvDone" hidden>
      <div class="tick" aria-hidden="true">&#10003;</div>
      <h3 tabindex="-1" id="rvDoneH"></h3>
      <p id="rvDoneP"></p>
      <div class="rv-g" id="rvG">
        <p class="rv-glead" id="rvGLead"></p>
        <a class="rv-gbtn" id="rvGBtn" href=""" + '"' + GOOGLE_REVIEW + '"' + """ target="_blank" rel="noopener">""" + ICON_G + """<span>[[review.google.btn]]</span></a>
        <p class="rv-gcopied" id="rvGCopied" role="status" hidden>[[review.google.copied]]</p>
      </div>
    </div>
  </div>
</div></section>

<dialog class="rv-dlg" id="rvDlg" aria-labelledby="rvDlgH">
  <form id="rvGoodForm" novalidate>
    <button type="button" class="rv-x" data-close aria-label="[[review.form.close|a]]">&times;</button>
    <div class="rv-dlg-ic" aria-hidden="true">""" + ICON_UP + """</div>
    <h2 id="rvDlgH">[[review.good.h]]</h2>
    <fieldset class="q" data-q="gstars"><legend>[[review.good.stars]]</legend>""" + stars('gstars') + """<p class="fe">[[review.form.starsErr]]</p></fieldset>
    <div class="fl"><label for="gcomment">[[review.good.comment]] <span class="opt">[[review.form.opt]]</span></label>
      <textarea id="gcomment" maxlength="2000" placeholder="[[review.good.commentPh|a]]"></textarea></div>
    <div class="fl"><label for="gname">[[review.form.name]] <span class="opt">[[review.form.opt]]</span></label>
      <input id="gname" autocomplete="name" maxlength="120"></div>
    <div class="hp" aria-hidden="true"><label for="rweb2">Website</label><input id="rweb2" tabindex="-1" autocomplete="off"></div>
    <p class="err" role="alert"></p>
    <button class="btn rv-send" type="submit">[[review.form.send]]</button>
  </form>
</dialog>
<div id="tsBox"></div>

<style>
  .rv-hero .kick svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
  .rv-blk{padding-top:36px}
  .rv-card{max-width:720px;margin:0 auto;background:#fff;border:1.5px solid var(--line);border-radius:24px;padding:22px 18px 26px;
      box-shadow:0 1px 2px rgba(10,33,72,.05),0 22px 48px -28px rgba(10,33,72,.35)}
  @media(min-width:640px){ .rv-card{padding:30px 34px 32px} }
  .rv-card h2,.rv-dlg h2{font-size:22px;letter-spacing:-.01em;color:var(--navy);outline:none}
  .rv-card #rvPick h2{text-align:center}
  .rv-two{display:grid;gap:14px;margin-top:20px}
  @media(min-width:560px){ .rv-two{grid-template-columns:1fr 1fr} }
  .rv-opt{display:flex;flex-direction:column;align-items:center;gap:6px;font:inherit;cursor:pointer;border-radius:20px;padding:24px 16px;
      border:2px solid var(--line);background:#fff;transition:.16s;min-height:44px}
  .rv-opt svg{width:46px;height:46px;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .rv-opt b{font-size:21px;font-weight:900;color:var(--navy)}
  .rv-opt small{font-size:13.5px;font-weight:600;color:var(--muted)}
  .rv-opt.good svg{stroke:#13804B}
  .rv-opt.bad svg{stroke:#C2410C}
  .rv-opt.good:hover,.rv-opt.good:focus-visible{border-color:#13804B;background:#F1FAF5}
  .rv-opt.bad:hover,.rv-opt.bad:focus-visible{border-color:#C2410C;background:#FFF6F1}
  .rv-opt:hover{transform:translateY(-2px)}
  .rv-back{border:0;background:none;font:inherit;font-size:14px;font-weight:800;color:var(--blue);cursor:pointer;padding:8px 0;min-height:44px;margin-bottom:4px}
  .rv-card .rv-sub{font-size:15px;color:var(--muted);font-weight:600;margin-top:8px;line-height:1.6}
  .g2{display:grid;gap:0 14px}
  @media(min-width:640px){ .g2{grid-template-columns:1fr 1fr} }
  .fl{margin-top:18px}
  fieldset{border:0;padding:0;margin:18px 0 0;min-width:0}
  .fl label,legend{display:block;font-size:14.5px;font-weight:800;color:var(--ink);margin-bottom:9px;line-height:1.4;padding:0}
  .fl .opt{font-weight:700;color:var(--muted)}
  .fl input,.fl textarea{width:100%;font:inherit;font-size:16px;color:var(--ink);background:#fff;
      border:1.5px solid var(--line);border-radius:14px;padding:13px 15px;outline:none;transition:.18s}
  .fl textarea{resize:vertical;min-height:110px}
  .fl input:focus,.fl textarea:focus{border-color:var(--blue);box-shadow:0 0 0 4px rgba(22,102,237,.13)}
  .q.bad input,.q.bad textarea{border-color:#C2410C}
  .rv-card .fe,.rv-dlg .fe{display:none;font-size:13px;color:#C2410C;font-weight:800;margin-top:7px}
  .q.bad .fe{display:block}
  .stars{display:flex;gap:6px}
  .st{position:relative;cursor:pointer;display:block;line-height:0}
  .st input{position:absolute;opacity:0;width:1px;height:1px}
  .st svg{width:44px;height:44px;fill:#E3EAF5;stroke:#C9D5E6;stroke-width:1;transition:.12s}
  .stars .st.on svg{fill:#F5B301;stroke:#E2A200}
  .st input:focus-visible+svg{outline:3px solid var(--blue);outline-offset:2px;border-radius:8px}
  .chk{display:flex;gap:10px;align-items:center;min-height:44px;margin-top:14px;font-size:15px;font-weight:700;color:var(--ink);cursor:pointer;line-height:1.45}
  .chk input{width:22px;height:22px;flex:0 0 22px;margin:0;accent-color:var(--blue)}
  .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
  .vh{position:absolute!important;width:1px!important;height:1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .rv-card .err,.rv-dlg .err{display:none;font-size:14px;color:#C2410C;font-weight:800;margin-top:16px}
  .err.on{display:block!important}
  .rv-send{width:100%;margin-top:20px;min-height:54px}
  .rv-send[disabled]{opacity:.75;cursor:progress}
  @media(min-width:640px){ .rv-card .rv-send{width:auto;min-width:220px} }
  .rv-card .fine{font-size:12.5px;color:var(--muted);font-weight:600;margin-top:16px;line-height:1.6}
  .rv-card [hidden]{display:none!important}
  .done{text-align:center;padding:18px 4px 8px}
  .done .tick{display:grid;place-items:center;width:60px;height:60px;border-radius:99px;background:var(--grad);color:#fff;font-size:28px;margin:0 auto 16px}
  .done h3{font-size:23px;outline:none;color:var(--navy)}
  .rv-g{margin:22px auto 4px;padding-top:20px;border-top:1px solid #E3EAF5;max-width:420px}
  .rv-card .done .rv-glead{margin:0 0 14px;color:var(--navy);font-weight:700}
  .rv-gbtn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 24px;border-radius:99px;
    font-weight:800;font-size:16px;text-decoration:none;background:#fff;color:var(--navy);border:2px solid #D5DEEA;transition:.15s}
  .rv-gbtn svg{width:22px;height:22px;flex:none}
  .rv-gbtn:hover{border-color:var(--blue)}
  .rv-g.big .rv-gbtn{width:100%;border-color:var(--blue);box-shadow:0 12px 30px -14px rgba(21,101,244,.55)}
  .rv-g:not(.big) .rv-gbtn{min-height:44px;font-size:14.5px;padding:0 18px}
  .rv-card .done .rv-gcopied{margin-top:10px;font-size:13.5px;color:#13804B;font-weight:800}
  .rv-card .done p{font-size:15.5px;color:var(--muted);font-weight:600;margin-top:10px;line-height:1.6}
  .rv-dlg{margin:auto;border:0;border-radius:24px;padding:0;width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;
      box-shadow:0 30px 80px -20px rgba(10,33,72,.5)}
  .rv-dlg::backdrop{background:rgba(10,33,72,.45)}
  .rv-dlg form{position:relative;padding:26px 22px 24px;text-align:center}
  .rv-dlg .fl{text-align:left}
  .rv-dlg legend{text-align:center;width:100%}
  .rv-dlg .stars{justify-content:center}
  .rv-dlg-ic{width:60px;height:60px;border-radius:99px;background:#E8F7EF;display:grid;place-items:center;margin:0 auto 12px}
  .rv-dlg-ic svg{width:30px;height:30px;fill:none;stroke:#13804B;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .rv-x{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;font-size:28px;line-height:1;color:#7d8da6;cursor:pointer;border-radius:12px}
  .rv-x:hover{background:var(--ice)}
  @media(max-width:380px){ .st svg{width:40px;height:40px} }
</style>
[[I18N_JS]]
<script>
[[I18N_T]]
(function(){
  var API='/api/feedback', LANG=/^es/i.test(document.documentElement.lang)?'es':'en';
  var $=function(i){ return document.getElementById(i); };
  var AGENT=(function(){ try{ var a=new URLSearchParams(location.search).get('a')||''; return /^[a-z0-9-]{1,60}$/.test(a)?a:''; }catch(e){ return ''; } })();
  var pick=$('rvPick'), badF=$('rvBadForm'), goodF=$('rvGoodForm'), dlg=$('rvDlg'), done=$('rvDone');
  var sent=false;
  function key(){ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID();
    var a=new Uint8Array(16); crypto.getRandomValues(a); return [].map.call(a,function(b){ return ('0'+b.toString(16)).slice(-2); }).join(''); }
  var KEY=key();

  /* ---- stars: fill up to the one chosen ---- */
  [].forEach.call(document.querySelectorAll('.stars'),function(box){
    var labels=box.querySelectorAll('.st');
    function paint(n){ [].forEach.call(labels,function(l,i){ l.classList.toggle('on',i<n); }); }
    box.addEventListener('change',function(e){ paint(+e.target.value); var q=box.closest('.q'); if(q) q.classList.remove('bad'); });
    [].forEach.call(labels,function(l,i){ l.addEventListener('mouseenter',function(){ paint(i+1); }); });
    box.addEventListener('mouseleave',function(){ var c=box.querySelector('input:checked'); paint(c?+c.value:0); });
  });
  function starsOf(g){ var c=document.querySelector('input[name="'+g+'"]:checked'); return c?+c.value:0; }

  /* ---- Turnstile, when the site has a key ---- */
  var TS={state:'idle',id:null,token:null,wait:[]};
  function tsFlush(){ var w=TS.wait; TS.wait=[]; w.forEach(function(f){ f(TS.token); }); }
  function tsInit(){
    if(TS.state!=='idle') return; TS.state='loading';
    fetch('/api/quote-request',{headers:{Accept:'application/json'}}).then(function(r){ return r.json(); }).then(function(d){
      if(!d||!d.turnstileSiteKey){ TS.state='off'; tsFlush(); return; }
      window.__shTs=function(){ TS.id=turnstile.render('#tsBox',{sitekey:d.turnstileSiteKey,appearance:'interaction-only',language:LANG,
        callback:function(t){ TS.token=t; TS.state='ready'; tsFlush(); }, 'expired-callback':function(){ TS.token=null; },
        'error-callback':function(){ TS.state='failed'; tsFlush(); }}); };
      var sc=document.createElement('script'); sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__shTs';
      sc.async=true; sc.onerror=function(){ TS.state='failed'; tsFlush(); }; document.head.appendChild(sc);
    }).catch(function(){ TS.state='off'; tsFlush(); });
  }
  function tsToken(){ return new Promise(function(ok){
    if(TS.token||TS.state==='off'||TS.state==='failed') return ok(TS.token);
    TS.wait.push(ok); if(TS.state==='idle') tsInit(); setTimeout(function(){ ok(TS.token); },15000); }); }
  function tsSpent(){ TS.token=null; if(TS.id!=null&&window.turnstile){ try{ turnstile.reset(TS.id); }catch(e){} } }

  /* ---- the two choices ---- */
  // Behind the dialog nobody could reach the check when it asks for a tap, so
  // it is drawn inside the form that is open. An iframe that moves loses what
  // it had: it is taken away and made again.
  function tsIn(f){
    var box=$('tsBox'), at=f.querySelector('.rv-send'); if(box.parentNode===f) return;
    if(TS.id!=null&&window.turnstile){ try{ turnstile.remove(TS.id); }catch(e){} TS.id=null; TS.token=null; }
    f.insertBefore(box,at);
    if(window.turnstile&&window.__shTs&&TS.state!=='idle') window.__shTs(); else tsInit();
  }
  function openGood(){
    tsIn(goodF);
    if(dlg.showModal){ dlg.showModal(); } else { dlg.setAttribute('open',''); }
    var first=dlg.querySelector('input[name="gstars"]'); if(first) first.focus();
  }
  function closeGood(){ if(dlg.close) dlg.close(); else dlg.removeAttribute('open'); if(!sent) $('rvGood').focus(); }
  $('rvGood').onclick=openGood;
  $('rvBad').onclick=function(){ tsIn(badF); pick.hidden=true; badF.hidden=false; badF.querySelector('h2').focus(); };
  badF.querySelector('[data-back]').onclick=function(){ badF.hidden=true; pick.hidden=false; $('rvBad').focus(); };
  dlg.querySelector('[data-close]').onclick=closeGood;
  dlg.addEventListener('click',function(e){ if(e.target===dlg) closeGood(); });
  [badF,goodF].forEach(function(f){ f.addEventListener('input',function(e){ var q=e.target.closest&&e.target.closest('.q'); if(q) q.classList.remove('bad'); }); });

  function mark(q,on){ document.querySelector('[data-q="'+q+'"]').classList.toggle('bad',on); return on; }
  function send(form,data){
    var err=form.querySelector('.err'), btn=form.querySelector('.rv-send'), label=btn.textContent;
    err.classList.remove('on'); btn.disabled=true; btn.textContent=T('sending');
    return tsToken().then(function(tok){
      data.turnstile=tok||''; data.idemKey=KEY; data.lang=LANG; data.agent=AGENT;
      return fetch(API,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});
    }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ if(r.ok&&d.ok) return d; throw {status:r.status,code:d.error}; }); },
      function(){ throw {status:0,code:'network'}; })
    .then(function(d){ tsSpent(); sent=true; return d; },function(e){
      tsSpent(); btn.disabled=false; btn.textContent=label;
      err.textContent=e.code==='rate'?T('errRate'):e.code==='bot'?T('errBot'):e.status===0?T('errNetwork'):T('errServer');
      err.classList.add('on'); throw e;
    });
  }
  /* ---- Google: offered to EVERY customer; only the emphasis follows the answer ---- */
  var LAST='';
  $('rvGBtn').addEventListener('click',function(){
    if(!LAST||!navigator.clipboard) return;
    navigator.clipboard.writeText(LAST).then(function(){ $('rvGCopied').hidden=false; },function(){});
  });
  function finish(good,callMe,comment){
    LAST=comment||'';
    $('rvG').classList.toggle('big',!!good);
    $('rvGLead').textContent=good?T('gLeadGood'):T('gLeadBad');
    $('rvDoneH').textContent=good?T('doneGoodH'):T('doneBadH');
    $('rvDoneP').textContent=good?T('doneGoodP'):(callMe?T('doneBadCall'):T('doneBadP'));
    pick.hidden=true; badF.hidden=true; done.hidden=false;
    $('rvCard').scrollIntoView({block:'start',behavior:'smooth'}); $('rvDoneH').focus({preventScroll:true});
  }

  goodF.addEventListener('submit',function(e){
    e.preventDefault();
    var s=starsOf('gstars');
    if(mark('gstars',!s)) return;
    send(goodF,{verdict:'good',stars:s,comment:$('gcomment').value.trim(),name:$('gname').value.trim(),website:$('rweb2').value})
      .then(function(){ closeGood(); finish(true,false,$('gcomment').value.trim()); },function(){});
  });
  badF.addEventListener('submit',function(e){
    e.preventDefault();
    var s=starsOf('bstars'), c=$('bcomment').value.trim(), ph=$('bphone').value.trim(), call=$('bcall').checked, d=ph.replace(/\\D/g,'');
    var bad=false;
    bad=mark('bcomment',c.length<3)||bad;
    bad=mark('bstars',!s)||bad;
    bad=mark('bphone',(call&&!ph)||(!!ph&&(d.length<10||d.length>15)))||bad;
    if(bad){ var err=badF.querySelector('.err'); err.textContent=T('errStep'); err.classList.add('on');
      var b=badF.querySelector('.q.bad'); if(b) b.scrollIntoView({block:'center',behavior:'smooth'}); return; }
    send(badF,{verdict:'bad',stars:s,comment:c,name:$('bname').value.trim(),phone:ph,callMe:call,website:$('rweb1').value})
      .then(function(){ finish(false,call,c); },function(){});
  });
})();
</script>
"""


if __name__ == '__main__':
    for code in i18n.targets():
        with i18n.language(code):
            body = i18n.render(BODY.replace('[[I18N_JS]]', i18n.js_dict('review.js'))
                                   .replace('[[I18N_T]]', i18n.JS_T))
            out = (shell.head(i18n.t('review.meta.title'), i18n.t('review.meta.desc'),
                              canonical='https://www.safehouseins.com/review', up='', link='review.html')
                   .replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"', 1)
                   + body + shell.footer())
            path = i18n.write('review.html', out)
            print(os.path.relpath(path, i18n.ROOT), len(out), 'bytes')
