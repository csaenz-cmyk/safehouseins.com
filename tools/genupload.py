#!/usr/bin/env python3
"""Builds upload.html (/upload, /es/upload): where a client sends the photos
and documents an agent asked for — the car, the registration, proof of
insurance.

The page posts to the site's own /api/documents (server/documents.js) in three
steps: start (the form's fields, Turnstile), one request per file, finish. One
file per request is what lets a client send as many as they need: no single
body comes near the platform's limit, and a file that fails is retried alone.
Large photos are made smaller in the browser before they go (longest side
2400 px, JPEG): a phone photo of a registration is still sharp at that size,
and it sends in a fraction of the time over a weak signal.

The text line is offered next to the form for anyone who would rather send the
photos by message. Words: locales/<lang>/upload.json. The page is noindex: it is
a tool an agent sends a client to, not something to find in a search.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shell, i18n, nap

ICON_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>'
ICON_CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/></svg>'
ICON_TEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-4-.9L3 20.5l1.4-4.6a8.9 8.9 0 0 1-.9-4 8.4 8.4 0 0 1 8.4-9 8.4 8.4 0 0 1 9 8.6z"/></svg>'
ICON_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>'

BODY = """
<header class="pg up-hero"><div class="wrap">
  <span class="kick">""" + ICON_LOCK + """[[upload.hero.kick]]</span>
  <h1>[[upload.hero.h1]]</h1>
  <p>[[upload.hero.lede]]</p>
</div></header>

<section class="blk up-blk"><div class="wrap up-grid">
  <aside class="up-what">
    <h2>[[upload.what.h]]</h2>
    <ul><li>[[upload.what.i1]]</li><li>[[upload.what.i2]]</li><li>[[upload.what.i3]]</li><li>[[upload.what.i4]]</li></ul>
  </aside>

  <div class="up-card" id="upCard">
    <form id="upForm" novalidate>
      <div class="fl q" data-q="name"><label for="uname">[[upload.form.name]]</label>
        <input id="uname" name="name" autocomplete="name" maxlength="120"><p class="fe">[[upload.form.nameErr]]</p></div>
      <div class="g2">
        <div class="fl q" data-q="policy"><label for="upolicy">[[upload.form.policy]] <span class="opt">[[upload.form.opt]]</span></label>
          <input id="upolicy" name="policy" maxlength="40" autocapitalize="characters" autocomplete="off" spellcheck="false">
          <span class="hint">[[upload.form.policyHint]]</span><p class="fe">[[upload.form.policyErr]]</p></div>
        <div class="fl q" data-q="phone"><label for="uphone">[[upload.form.phone]] <span class="opt">[[upload.form.opt]]</span></label>
          <input id="uphone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(915) 000-0000" maxlength="20">
          <span class="hint">[[upload.form.phoneHint]]</span><p class="fe">[[upload.form.phoneErr]]</p></div>
      </div>
      <div class="fl q" data-q="files"><span class="lbl" id="ufilesL">[[upload.form.files]]</span>
        <label class="drop" id="upDrop" for="ufiles">
          <span class="dr-ic">""" + ICON_CAM + """</span>
          <span><b id="upDropB">[[upload.form.dropB]]</b><small>[[upload.form.dropS]]</small></span>
        </label>
        <input id="ufiles" class="vh" type="file" multiple accept="image/*,application/pdf,.pdf,.heic,.heif" aria-labelledby="ufilesL">
        <p class="up-count" id="upCount" hidden></p>
        <ul class="up-list" id="upList" aria-live="polite"></ul>
        <p class="fe">[[upload.form.filesErr]]</p></div>
      <div class="fl q" data-q="note"><label for="unote">[[upload.form.note]] <span class="opt">[[upload.form.opt]]</span></label>
        <textarea id="unote" name="note" maxlength="2000" placeholder="[[upload.form.notePh|a]]"></textarea></div>
      <div class="hp" aria-hidden="true"><label for="uweb">Website</label><input id="uweb" name="website" tabindex="-1" autocomplete="off"></div>
      <div id="tsBox"></div>
      <p class="err" id="upErr" role="alert"></p>
      <button class="btn up-send" id="upSend" type="submit">""" + ICON_UP + """<span id="upSendTx">[[upload.form.submit]]</span></button>
      <p class="fine">[[upload.form.fine]]</p>
    </form>

    <div class="done" id="upDone" hidden>
      <div class="tick" aria-hidden="true">&#10003;</div>
      <h3 tabindex="-1">[[upload.js.doneH]]</h3>
      <p id="upDoneP"></p>
      <p class="ref">[[upload.js.doneRef]] <b id="upDoneId"></b></p>
      <p class="some" id="upDoneSome" hidden></p>
      <button class="btn ghost" id="upAgain" type="button">[[upload.js.again]]</button>
    </div>
  </div>

  <aside class="up-sms">
    <span class="up-sms-ic">""" + ICON_TEXT + """</span>
    <div><h2>[[upload.sms.h]]</h2>
    <p>[[upload.sms.p]]</p>
    <a class="btn ghost" href=\"""" + nap.tel_link('text') + """\">[[upload.sms.btn]]</a></div>
  </aside>
</div></section>

<style>
  .up-hero .kick svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
  .up-blk{padding-top:36px}
  .up-grid{display:grid;gap:22px;grid-template-areas:"what" "form" "sms"}
  @media(min-width:960px){ .up-grid{grid-template-columns:minmax(0,1fr) 340px;grid-template-areas:"form what" "form sms";grid-template-rows:auto 1fr;align-items:start;gap:22px 34px}
    .up-grid .up-what{padding-top:10px} }
  .up-card{grid-area:form;background:#fff;border:1.5px solid var(--line);border-radius:24px;padding:8px 18px 22px;
      box-shadow:0 1px 2px rgba(10,33,72,.05),0 22px 48px -28px rgba(10,33,72,.35)}
  @media(min-width:640px){ .up-card{padding:14px 32px 28px} }
  .up-what{grid-area:what}
  .up-what h2,.up-sms h2{font-size:19px;letter-spacing:-.01em}
  section.blk .up-what ul{list-style:none;margin:12px 0 0;padding:0}
  section.blk .up-what li{position:relative;padding-left:26px;margin:9px 0;font-size:15px;font-weight:600;color:#25344b}
  .up-what li::before{content:"";position:absolute;left:2px;top:.35em;width:14px;height:14px;border-radius:50%;
      background:var(--blue) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'><path d='M20 6 9 17l-5-5'/></svg>") center/9px no-repeat}
  .up-sms{grid-area:sms;display:flex;gap:14px;background:var(--ice);border:1.5px solid var(--ice2);border-radius:20px;padding:18px}
  .up-sms-ic{flex:0 0 42px;height:42px;border-radius:12px;background:var(--grad);display:grid;place-items:center}
  .up-sms-ic svg{width:21px;height:21px;fill:none;stroke:#fff;stroke-width:2;stroke-linejoin:round}
  section.blk .up-sms p{font-size:14.5px;margin-top:6px;color:#33415A}
  .up-sms .btn{margin-top:12px}
  .g2{display:grid;gap:0 14px}
  @media(min-width:640px){ .g2{grid-template-columns:1fr 1fr} }
  .fl{margin-top:18px}
  .fl label,.fl .lbl{display:block;font-size:14.5px;font-weight:800;color:var(--ink);margin-bottom:9px;line-height:1.4}
  .fl .opt{font-weight:700;color:var(--muted)}
  .fl .hint{display:block;font-size:12.5px;color:var(--muted);font-weight:600;margin-top:7px}
  .fl input,.fl textarea{width:100%;font:inherit;font-size:16px;color:var(--ink);background:#fff;
      border:1.5px solid var(--line);border-radius:14px;padding:13px 15px;outline:none;transition:.18s}
  .fl textarea{resize:vertical;min-height:96px}
  .fl input:focus,.fl textarea:focus{border-color:var(--blue);box-shadow:0 0 0 4px rgba(22,102,237,.13)}
  .q.bad input,.q.bad textarea,.q.bad .drop{border-color:#C2410C}
  .up-card .fe{display:none;font-size:13px;color:#C2410C;font-weight:800;margin-top:7px}
  .up-card .q.bad .fe{display:block}
  .q.bad .hint{display:none}
  .fl .drop{display:flex;align-items:center;gap:14px;border:1.5px dashed #9FC0F5;border-radius:16px;padding:18px 16px;background:var(--ice);
      cursor:pointer;transition:.15s;margin:0}
  .fl .drop:hover,.fl .drop.over{border-color:var(--blue);background:#E6F0FF}
  .drop .dr-ic{flex:0 0 46px;height:46px;border-radius:13px;background:var(--grad);display:grid;place-items:center}
  .drop svg{width:23px;height:23px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .drop b{display:block;color:var(--navy);font-weight:800;font-size:15.5px}
  .drop small{display:block;color:var(--muted);font-weight:600;font-size:12.5px;margin-top:3px;line-height:1.45}
  #ufiles:focus-visible+.up-count,#ufiles:focus-visible~.drop{outline:3px solid var(--blue)}
  .up-count{font-size:13px;font-weight:800;color:var(--navy);margin-top:12px}
  section.blk .up-list{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}
  section.blk .up-list li{display:grid;grid-template-columns:48px minmax(0,1fr) auto;gap:12px;align-items:center;margin:0;
      border:1.5px solid var(--line);border-radius:14px;padding:8px 10px 8px 8px;background:#fff;font-size:14px}
  .up-list li.bad{border-color:#F3B49A;background:#FFF8F4}
  .up-list li.ok{border-color:#BFE3CF}
  .up-th{width:48px;height:48px;border-radius:10px;background:var(--ice);display:grid;place-items:center;overflow:hidden;
      font-size:11px;font-weight:900;letter-spacing:.05em;color:var(--blue)}
  .up-th img{width:100%;height:100%;object-fit:cover}
  .up-nm{min-width:0}
  .up-nm b{display:block;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .up-st{display:block;font-size:12.5px;font-weight:700;color:var(--muted);margin-top:2px}
  .up-list li.ok .up-st{color:#13804B}
  .up-list li.bad .up-st{color:#C2410C}
  .up-bar{display:block;height:4px;border-radius:9px;background:var(--ice);margin-top:6px;overflow:hidden}
  .up-bar i{display:block;height:100%;width:0;background:var(--grad);transition:width .2s}
  .up-x{border:0;background:none;font:inherit;font-size:13px;font-weight:800;color:var(--blue);cursor:pointer;padding:10px 6px;min-height:44px}
  .up-x:hover{text-decoration:underline}
  .vh,.fl input.vh{position:absolute!important;width:1px!important;height:1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
  .up-card .err{display:none;font-size:14px;color:#C2410C;font-weight:800;margin-top:16px}
  .up-card .err.on{display:block}
  .up-send{width:100%;margin-top:20px;min-height:54px;gap:10px}
  .up-send svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
  .up-send[disabled]{opacity:.75;cursor:progress}
  @media(min-width:640px){ .up-send{width:auto;min-width:240px} }
  .up-card .fine{font-size:12.5px;color:var(--muted);font-weight:600;margin-top:16px;line-height:1.6}
  .up-card [hidden]{display:none!important}
  .done{text-align:center;padding:26px 4px 8px}
  .done .tick{display:grid;place-items:center;width:60px;height:60px;border-radius:99px;background:var(--grad);color:#fff;font-size:28px;margin:0 auto 16px}
  .done h3{font-size:23px;outline:none;color:var(--navy)}
  .up-card .done p{font-size:15.5px;color:var(--muted);font-weight:600;margin-top:10px;line-height:1.6}
  .done .ref b{color:var(--navy);white-space:nowrap}
  .up-card .done .some{color:#7A4600;background:#FFF4E0;border-radius:12px;padding:10px 12px}
  .done .btn{margin-top:18px}
</style>
[[I18N_JS]]
<script>
[[I18N_T]]
(function(){
  var API='/api/documents/', MAXF=10*1024*1024, MAXPX=2400, LANG=/^es/i.test(document.documentElement.lang)?'es':'en';
  var $=function(i){ return document.getElementById(i); };
  var form=$('upForm'), list=$('upList'), input=$('ufiles'), drop=$('upDrop'), err=$('upErr'), btn=$('upSend'), btnTx=$('upSendTx');
  var SUBMIT=btnTx.textContent, items=[], up=null, busy=false;
  var OK_TYPES=/^(image\\/(jpeg|png|webp|heic|heif)|application\\/pdf)$/i, OK_EXT=/\\.(jpe?g|png|webp|heic|heif|pdf)$/i;
  var SHRINK=/^image\\/(jpeg|png|webp)$/i;

  function kb(n){ return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'; }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function key(){ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID();
    var a=new Uint8Array(16); crypto.getRandomValues(a); return [].map.call(a,function(b){ return ('0'+b.toString(16)).slice(-2); }).join(''); }

  /* ---- the list of files ---- */
  function add(files){
    [].forEach.call(files||[],function(f){
      var it={file:f,state:'wait',msg:''};
      var okType=OK_TYPES.test(f.type||'')||OK_EXT.test(f.name||'');
      if(!okType){ it.state='bad'; it.msg=T('type'); it.final=true; }
      else if(f.size>MAXF&&!SHRINK.test(f.type||'')){ it.state='bad'; it.msg=T('size'); it.final=true; }
      items.push(it); draw(it);
    });
    input.value=''; count();
    var q=document.querySelector('[data-q="files"]'); if(items.some(live)) q.classList.remove('bad');
  }
  function live(it){ return !it.final; }
  function draw(it){
    var li=it.el||document.createElement('li'); it.el=li;
    if(!li.parentNode){
      var th='<span class="up-th">'+(/\\.pdf$/i.test(it.file.name)||it.file.type==='application/pdf'?'PDF':(/heic|heif/i.test(it.file.type+it.file.name)?'HEIC':''))+'</span>';
      li.innerHTML=th+'<span class="up-nm"><b></b><span class="up-st"></span><span class="up-bar" hidden><i></i></span></span><button type="button" class="up-x">'+esc(T('remove'))+'</button>';
      li.querySelector('b').textContent=it.file.name||'photo.jpg';
      if(SHRINK.test(it.file.type||'')&&window.URL){ var img=new Image(); img.alt=''; img.src=it.url=URL.createObjectURL(it.file); li.querySelector('.up-th').appendChild(img); }
      li.querySelector('.up-x').onclick=function(){ if(busy) return; items.splice(items.indexOf(it),1); if(it.url) URL.revokeObjectURL(it.url); li.remove(); count(); };
      list.appendChild(li);
    }
    li.className=it.state==='ok'?'ok':it.state==='bad'?'bad':'';
    var st={wait:T('wait')+' · '+kb(it.file.size),prep:T('prep'),up:T('up',{p:it.p||0}),ok:T('ok'),bad:it.msg||T('bad')}[it.state];
    li.querySelector('.up-st').textContent=st;
    var bar=li.querySelector('.up-bar'); bar.hidden=it.state!=='up'; bar.firstChild.style.width=(it.p||0)+'%';
    li.querySelector('.up-x').hidden=busy||it.state==='ok';
  }
  function count(){
    var n=items.length, size=items.reduce(function(s,it){ return s+it.file.size; },0), c=$('upCount');
    c.hidden=!n; c.textContent=n===1?T('count1',{size:kb(size)}):T('count',{n:n,size:kb(size)});
    $('upDropB').textContent=n?T('dropMore'):DROPB;
  }
  var DROPB=$('upDropB').textContent;
  input.addEventListener('change',function(){ add(input.files); });
  ['dragenter','dragover'].forEach(function(t){ drop.addEventListener(t,function(e){ e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave','drop'].forEach(function(t){ drop.addEventListener(t,function(e){ e.preventDefault(); drop.classList.remove('over'); }); });
  drop.addEventListener('drop',function(e){ if(!busy&&e.dataTransfer) add(e.dataTransfer.files); });
  drop.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); input.click(); } });
  drop.tabIndex=0;

  /* ---- a big photo is made smaller before it goes ---- */
  function shrink(f){
    return new Promise(function(done){
      if(!SHRINK.test(f.type||'')||(f.size<1.5*1048576&&f.type!=='image/png')||!window.URL) return done(f);
      var img=new Image(), u=URL.createObjectURL(f);
      img.onload=function(){
        var w=img.naturalWidth, h=img.naturalHeight, r=Math.min(1,MAXPX/Math.max(w,h));
        if(r===1&&f.size<=MAXF&&f.type!=='image/png'){ URL.revokeObjectURL(u); return done(f); }
        var c=document.createElement('canvas'); c.width=Math.round(w*r); c.height=Math.round(h*r);
        var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
        URL.revokeObjectURL(u);
        c.toBlob(function(b){
          if(!b||(b.size>=f.size&&f.size<=MAXF)) return done(f);
          done(new File([b],(f.name||'photo').replace(/\\.[^.]*$/,'')+'.jpg',{type:'image/jpeg'}));
        },'image/jpeg',0.85);
      };
      img.onerror=function(){ URL.revokeObjectURL(u); done(f); };
      img.src=u;
    });
  }

  /* ---- Cloudflare Turnstile, when the site has a key ---- */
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
  form.addEventListener('focusin',tsInit,{once:true});
  form.addEventListener('input',function(e){ var q=e.target.closest&&e.target.closest('.q'); if(q) q.classList.remove('bad'); });

  /* ---- sending ---- */
  function val(id){ return $(id).value.trim(); }
  function bad(q,on){ document.querySelector('[data-q="'+q+'"]').classList.toggle('bad',on); return on; }
  function check(){
    var e=false;
    e=bad('name',val('uname').length<2)||e;
    var p=val('upolicy'); e=bad('policy',!!p&&!/^[A-Za-z0-9 .\\/-]{2,40}$/.test(p))||e;
    var ph=val('uphone').replace(/\\D/g,''); e=bad('phone',!!val('uphone')&&(ph.length<10||ph.length>15))||e;
    e=bad('files',!items.some(function(it){ return it.state!=='ok'&&!it.final; })&&!items.some(function(it){ return it.state==='ok'; }))||e;
    return !e;
  }
  function post(step,data){
    return fetch(API+step,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)})
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ if(r.ok&&d.ok) return d; throw {status:r.status,code:d.error||('http'+r.status)}; }); },
        function(){ throw {status:0,code:'network'}; });
  }
  function start(){
    if(up) return Promise.resolve(up);
    return tsToken().then(function(tok){
      return post('start',{name:val('uname'),policy:val('upolicy'),phone:val('uphone'),note:val('unote'),lang:LANG,
        website:$('uweb').value,idemKey:key(),turnstile:tok||''});
    }).then(function(d){ tsSpent(); up={id:d.id,token:d.token}; return up; },function(e){ tsSpent(); throw e; });
  }
  function sendOne(it){
    return new Promise(function(ok,no){
      var fd=new FormData(); fd.append('id',up.id); fd.append('token',up.token); fd.append('file',it.blob,it.blob.name||it.file.name);
      var x=new XMLHttpRequest(); x.open('POST',API+'file'); x.timeout=240000; x.setRequestHeader('Accept','application/json');
      x.upload.onprogress=function(e){ if(e.lengthComputable){ it.p=Math.min(99,Math.round(e.loaded/e.total*100)); draw(it); } };
      x.onload=function(){ var d={}; try{ d=JSON.parse(x.responseText); }catch(e){}
        if(x.status===200&&d.ok) ok(d); else no({status:x.status,code:d.error||('http'+x.status)}); };
      x.onerror=x.ontimeout=function(){ no({status:0,code:'network'}); };
      x.send(fd);
    });
  }
  function attempt(it,tries){
    it.state='up'; it.p=0; draw(it);
    return sendOne(it).then(function(){ it.state='ok'; it.p=100; draw(it); },function(e){
      if(e.code==='file-type'){ it.state='bad'; it.msg=T('type'); it.final=true; draw(it); return; }
      if(e.code==='file-size'){ it.state='bad'; it.msg=T('size'); it.final=true; draw(it); return; }
      if(e.status===403||e.status===410||e.code==='closed'){ up=null; throw e; }
      if(e.code==='too-many'||e.code==='total-size'){ throw e; }
      if(tries<3) return new Promise(function(r){ setTimeout(r,1200*tries); }).then(function(){ return attempt(it,tries+1); });
      it.state='bad'; it.msg=T('fail'); draw(it); throw e;
    });
  }
  function run(){
    var todo=items.filter(function(it){ return it.state!=='ok'&&!it.final; });
    var total=todo.length, i=0;
    return todo.reduce(function(p,it){
      return p.then(function(){
        i++; btnTx.textContent=T('sending',{i:i,n:total});
        it.state='prep'; draw(it);
        return shrink(it.file).then(function(b){
          it.blob=b;
          if(b.size>MAXF){ it.state='bad'; it.msg=T('size'); it.final=true; draw(it); return; }
          return attempt(it,1);
        });
      });
    },Promise.resolve());
  }
  function lock(on){ busy=on; btn.disabled=on; if(!on) btnTx.textContent=SUBMIT; items.forEach(draw);
    ['uname','upolicy','uphone','unote','ufiles'].forEach(function(id){ $(id).disabled=on; }); }
  function fail(e){
    var c=(e&&e.code)||'';
    err.textContent=c==='rate'?T('errRate'):c==='bot'?T('errBot'):c==='network'||e.status===0?T('errNetwork'):c==='none'?T('errNone'):T('errServer');
    err.classList.add('on'); lock(false);
  }
  form.addEventListener('submit',function(e){
    e.preventDefault(); if(busy) return;
    err.classList.remove('on');
    if(!check()){ err.textContent=T('errStep'); err.classList.add('on'); var b=form.querySelector('.q.bad'); if(b) b.scrollIntoView({block:'center',behavior:'smooth'}); return; }
    lock(true);
    start().then(run).then(function(){
      var sent=items.filter(function(it){ return it.state==='ok'; }).length;
      if(!sent) throw {code:'none'};
      return post('finish',{id:up.id,token:up.token});
    }).then(function(d){
      var left=items.filter(function(it){ return it.state!=='ok'; }).length;
      $('upDoneP').textContent=T('doneP',{name:val('uname').split(' ')[0]});
      $('upDoneId').textContent=d.id;
      $('upDoneSome').hidden=!left; $('upDoneSome').textContent=T('doneSome',{n:left});
      form.hidden=true; $('upDone').hidden=false; lock(false);
      $('upCard').scrollIntoView({block:'start',behavior:'smooth'}); $('upDone').querySelector('h3').focus({preventScroll:true});
    }).catch(fail);
  });
  $('upAgain').onclick=function(){
    items.forEach(function(it){ if(it.url) URL.revokeObjectURL(it.url); }); items=[]; list.innerHTML=''; up=null;
    $('unote').value=''; count(); err.classList.remove('on'); $('upDone').hidden=true; form.hidden=false;
    $('upDrop').scrollIntoView({block:'center',behavior:'smooth'});
  };
  addEventListener('beforeunload',function(e){ if(busy){ e.preventDefault(); e.returnValue=''; } });
})();
</script>
"""


if __name__ == '__main__':
    for code in i18n.targets():
        with i18n.language(code):
            body = i18n.render(BODY.replace('[[I18N_JS]]', i18n.js_dict('upload.js', 'upload.form'))
                                   .replace('[[I18N_T]]', i18n.JS_T))
            out = (shell.head(i18n.t('upload.meta.title'), i18n.t('upload.meta.desc'),
                              canonical='https://www.safehouseins.com/upload', up='', link='upload.html')
                   .replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"', 1)
                   + body + shell.footer())
            path = i18n.write('upload.html', out)
            print(os.path.relpath(path, i18n.ROOT), len(out), 'bytes')
