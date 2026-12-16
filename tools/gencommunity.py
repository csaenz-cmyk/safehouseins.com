#!/usr/bin/env python3
"""Builds /community/ and /es/community/ — Safe House Cares, where the agency
documents what it does for the community, starting with the Holiday Giving
Drive of December 23, 2026.

While an initiative is upcoming the page is an invitation: what to bring, where
and when, how to volunteer. Once it has happened, its block becomes the record
of it — real photos, the date, who took part — and the next initiative is added
above it. One page, one block per initiative; a long story goes to the blog and
is linked from its block. No page per city or per kind of donation.

Rules this page keeps, and why:
- It is not a sales page. No quote button in the body, no price, no mention of
  a policy, and it says so in words: anyone can give, client or not. Texas and
  New Mexico regulate inducements tied to selling insurance; giving here is
  never tied to buying anything.
- Calls, texts and emails from this page carry data-sh-skip, so a donor
  phoning to arrange a drop-off is not counted in Google Analytics as a
  click_to_call — a key event that means someone wants insurance.
- No photo until there is a real one, taken with permission (see the Safe
  House Cares proposal): the hero is typographic until then.
- No Event structured data yet: where the December 23 hand-out takes place has
  not been confirmed. Drop-off at the office is the only place stated.

Words: locales/<lang>/community.json.
"""
import os, sys, json, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shell, i18n, nap

t = i18n.t
UP = '../'
LINK = 'community/'
CANONICAL = i18n.SITE + '/community/'

# The initiatives, newest first. `status` is 'upcoming' (the page invites) or
# 'done' (the page documents: photos with consent on file, what happened).
INITIATIVES = [
    {'slug': 'holiday-drive-2026', 'date': '2026-12-23', 'status': 'upcoming'},
]

I_CLOTHES = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3a4 4 0 0 1-8 0z"/></svg>'
I_FOOD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16l-1.5 9a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7z"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'
I_TOY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M12 9v11.5M3.5 13.5h17M12 9c-1.5-3-5.5-4-5.5-1.5S10 9 12 9c1.5-3 5.5-4 5.5-1.5S14 9 12 9z"/></svg>'
I_MORE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/></svg>'
I_CAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>'
I_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>'
I_CALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>'
I_TEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.9 8.9 0 0 1-4-.9L3 20.5l1.4-4.6a8.9 8.9 0 0 1-.9-4 8.4 8.4 0 0 1 8.4-9 8.4 8.4 0 0 1 9 8.6z"/></svg>'
I_MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M3 6l9 6.5L21 6"/></svg>'
I_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/></svg>'


def tel(n):
    return '+1' + n.replace('-', '')


def card(icon, key):
    return ('<article class="cc-item"><span class="cc-ic">' + icon + '</span><h3>' + t('community.give.%s.h' % key)
            + '</h3><p>' + t('community.give.%s.p' % key) + '</p></article>')


def body():
    mail = 'mailto:' + nap.EMAIL + '?subject=' + urllib.parse.quote(t('community.help.mailSubject'))
    skip = ' data-sh-skip'
    return """
<header class="cc-hero"><div class="wrap">
  <p class="cc-kick"><img src="../assets/safehouse-heart-white.png" alt="" width="18" height="16">""" + t('community.hero.kick') + """</p>
  <h1>""" + t('community.hero.h1') + """</h1>
  <p class="cc-lede">""" + t('community.hero.lede') + """</p>
  <div class="cc-when">
    <span>""" + I_CAL + """<b>""" + t('community.hero.date') + """</b></span>
    <span>""" + I_PIN + t('community.hero.where') + """</span>
  </div>
  <div class="cc-ctas">
    <a class="btn cc-btn" href="#give">""" + t('community.hero.cta') + """</a>
    <a class="btn ghost" href="#help">""" + t('community.hero.cta2') + """</a>
  </div>
</div></header>

<section class="blk cc-why" id="holiday-drive-2026"><div class="wrap cc-narrow">
  <h2>""" + t('community.why.h') + """</h2>
  <p>""" + t('community.why.p1') + """</p>
  <p class="cc-note">""" + t('community.why.p2') + """</p>
</div></section>

<section class="blk tint" id="give"><div class="wrap">
  <h2>""" + t('community.give.h') + """</h2>
  <p class="cc-sub">""" + t('community.give.lede') + """</p>
  <div class="cc-grid">""" + card(I_CLOTHES, 'clothes') + card(I_FOOD, 'food') + card(I_TOY, 'toys') + card(I_MORE, 'more') + """</div>
  <p class="cc-not">""" + t('community.give.not') + """</p>
</div></section>

<section class="blk"><div class="wrap cc-two">
  <div>
    <h2>""" + t('community.how.h') + """</h2>
    <ol class="cc-steps">
      <li><b>""" + t('community.how.s1h') + """</b><span>""" + t('community.how.s1p') + """</span></li>
      <li><b>""" + t('community.how.s2h') + """</b><span>""" + t('community.how.s2p') + """</span></li>
      <li><b>""" + t('community.how.s3h') + """</b><span>""" + t('community.how.s3p') + """</span></li>
    </ol>
  </div>
  <aside class="cc-drop">
    <h3>""" + I_PIN + t('community.drop.h') + """</h3>
    <p class="cc-place"><b>""" + t('community.drop.name') + """</b><br>""" + nap.STREET + """<br>""" + nap.CITY + ', ' + nap.REGION + ' ' + nap.POSTAL + """</p>
    <p class="cc-hours">""" + t('community.drop.hours') + """</p>
    <a class="cc-map" href=\"""" + nap.GOOGLE_MAPS_URL + """\" target="_blank" rel="noopener">""" + t('community.drop.maps') + """ &rarr;</a>
  </aside>
</div></section>

<section class="blk cc-help" id="help"><div class="wrap cc-narrow">
  <h2>""" + t('community.help.h') + """</h2>
  <p>""" + t('community.help.p') + """</p>
  <div class="cc-ways">
    <a href="tel:""" + tel(nap.CALL) + '"' + skip + """><span>""" + I_CALL + """</span><small>""" + t('community.help.call') + """</small><b>""" + nap.CALL + """</b></a>
    <a href="sms:""" + tel(nap.TEXT) + '"' + skip + """><span>""" + I_TEXT + """</span><small>""" + t('community.help.text') + """</small><b>""" + nap.TEXT + """</b></a>
    <a href=\"""" + mail + '"' + skip + """><span>""" + I_MAIL + """</span><small>""" + t('community.help.email') + """</small><b>""" + nap.EMAIL + """</b></a>
  </div>
</div></section>

<section class="blk tint cc-share"><div class="wrap cc-narrow">
  <h2>""" + t('community.share.h') + """</h2>
  <p>""" + t('community.share.p') + """</p>
  <button class="btn ghost" id="ccShare" type="button">""" + I_SHARE + """<span id="ccShareTx">""" + t('community.share.btn') + """</span></button>
</div></section>

<section class="blk cc-after"><div class="wrap cc-narrow">
  <p class="cc-mark"><img src="../assets/safehouse-heart.png" alt="" width="26" height="23"></p>
  <h2>""" + t('community.after.h') + """</h2>
  <p>""" + t('community.after.p') + """</p>
</div></section>

<style>
  .cc-hero{position:relative;overflow:hidden;background:
      radial-gradient(900px 420px at 85% -10%,rgba(255,196,140,.35),transparent 60%),
      radial-gradient(700px 380px at 0% 110%,rgba(0,194,255,.22),transparent 60%),
      linear-gradient(160deg,#0A2148 0%,#102D63 55%,#16397A 100%);
      color:#fff;padding:64px 0 60px}
  .cc-hero .wrap{position:relative}
  .cc-kick{display:inline-flex;align-items:center;gap:9px;font-size:12.5px;font-weight:800;letter-spacing:.12em;
      text-transform:uppercase;color:#FFD9B3;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);
      padding:8px 14px;border-radius:99px}
  .cc-kick img{width:18px;height:auto}
  .cc-hero h1{font-size:clamp(32px,6.2vw,60px);font-weight:900;letter-spacing:-.03em;line-height:1.04;
      max-width:15.5em;margin-top:22px;color:#fff}
  .cc-lede{font-size:clamp(16.5px,2.2vw,20px);font-weight:500;line-height:1.55;color:#D7E3F7;max-width:36em;margin-top:18px}
  .cc-when{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:26px;font-size:15.5px;color:#fff}
  .cc-when span{display:inline-flex;align-items:center;gap:9px}
  .cc-when svg{width:20px;height:20px;fill:none;stroke:#FFC48C;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .cc-ctas{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
  .cc-hero .btn.ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.35)}
  .cc-btn{background:linear-gradient(115deg,#FF9F5A,#FFC48C);color:#3A1D05;box-shadow:0 14px 30px -14px rgba(255,159,90,.8)}
  .cc-narrow{max-width:760px}
  section.blk h2{font-size:clamp(24px,3.6vw,34px);font-weight:900;letter-spacing:-.02em;line-height:1.15}
  .cc-why p{font-size:17.5px;line-height:1.65}
  section.blk p.cc-note{border-left:3px solid #FF9F5A;padding:4px 0 4px 16px;color:#3B475A;font-weight:600}
  .cc-sub{max-width:40em}
  .cc-grid{display:grid;gap:14px;margin-top:26px;grid-template-columns:1fr}
  @media(min-width:640px){ .cc-grid{grid-template-columns:1fr 1fr} }
  @media(min-width:960px){ .cc-grid{grid-template-columns:repeat(4,1fr)} }
  .cc-item{background:#fff;border:1.5px solid var(--line);border-radius:20px;padding:22px 20px 20px;
      box-shadow:0 1px 2px rgba(10,33,72,.04),0 18px 40px -30px rgba(10,33,72,.35)}
  .cc-ic{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:14px;background:#FFF1E4}
  .cc-ic svg{width:23px;height:23px;fill:none;stroke:#D9692A;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .cc-item h3{font-size:18px;font-weight:800;margin-top:14px;color:var(--navy)}
  section.blk .cc-item p{font-size:15px;margin-top:6px;line-height:1.55}
  section.blk p.cc-not{font-size:14px;color:var(--muted);margin-top:18px}
  .cc-two{display:grid;gap:28px}
  @media(min-width:960px){ .cc-two{grid-template-columns:minmax(0,1fr) 380px;gap:56px;align-items:start} }
  section.blk ol.cc-steps{list-style:none;margin:22px 0 0;padding:0;counter-reset:s}
  section.blk .cc-steps li{counter-increment:s;position:relative;padding:0 0 22px 58px;margin:0}
  .cc-steps li::before{content:counter(s);position:absolute;left:0;top:-2px;width:40px;height:40px;border-radius:50%;
      display:grid;place-items:center;font-weight:900;color:#fff;background:var(--navy)}
  .cc-steps b{display:block;font-size:17px;color:var(--navy)}
  .cc-steps span{display:block;font-size:15.5px;color:#3B475A;margin-top:3px;line-height:1.55}
  .cc-drop{background:var(--ice);border-radius:22px;padding:24px 24px 22px}
  .cc-drop h3{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--blue)}
  .cc-drop h3 svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2}
  section.blk .cc-place{font-size:17px;line-height:1.55;color:var(--navy);margin-top:12px}
  section.blk .cc-hours{font-size:14.5px;color:#3B475A;margin-top:10px}
  .cc-map{display:inline-block;margin-top:12px;font-weight:800;font-size:14.5px;color:var(--blue)}
  .cc-ways{display:grid;gap:12px;margin-top:24px;grid-template-columns:1fr}
  @media(min-width:760px){ .cc-ways{grid-template-columns:repeat(3,1fr)} }
  .cc-ways a{display:flex;flex-direction:column;gap:4px;background:#fff;border:1.5px solid var(--line);border-radius:18px;
      padding:18px;color:var(--navy);text-decoration:none;min-width:0}
  .cc-ways a:hover{border-color:var(--blue)}
  .cc-ways span{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--ice);margin-bottom:6px}
  .cc-ways svg{width:20px;height:20px;fill:none;stroke:var(--blue);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .cc-ways small{font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
  .cc-help .cc-narrow{max-width:900px}
  .cc-ways b{font-size:16px;overflow-wrap:anywhere}
  .cc-share .btn{margin-top:20px}
  .cc-share .btn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2}
  .cc-after{text-align:center}
  .cc-after .cc-narrow{max-width:620px}
  .cc-mark img{width:26px;height:auto;margin:0 auto}
  .cc-after p{color:#3B475A}
</style>
<script>
(function(){
  var b=document.getElementById('ccShare'), tx=document.getElementById('ccShareTx');
  if(!b) return;
  var data={title:document.title,text:""" + json.dumps(t('community.share.shareText')) + """,url:location.origin+location.pathname};
  b.addEventListener('click',function(){
    if(navigator.share){ navigator.share(data).catch(function(){}); return; }
    var done=function(){ var o=tx.textContent; tx.textContent=""" + json.dumps(t('community.share.copied')) + """; setTimeout(function(){tx.textContent=o;},2200); };
    if(navigator.clipboard){ navigator.clipboard.writeText(data.url).then(done,function(){}); }
  });
})();
</script>
"""


def ld():
    page = {
        '@context': 'https://schema.org', '@type': 'WebPage',
        'name': t('community.meta.title'), 'description': t('community.meta.desc'),
        'url': i18n.url('community/'), 'inLanguage': i18n.lang(),
        'publisher': {'@type': 'InsuranceAgency', 'name': nap.NAME, 'url': nap.SITE + '/',
                      'address': {'@type': 'PostalAddress', 'streetAddress': nap.STREET, 'addressLocality': nap.CITY,
                                  'addressRegion': nap.REGION, 'postalCode': nap.POSTAL, 'addressCountry': nap.COUNTRY}},
    }
    return '<script type="application/ld+json">' + json.dumps(page, ensure_ascii=False) + '</script>\n'


def rewrite(doc):
    """The shell writes links from the root; this page is one level down."""
    import genguides
    return genguides.rewrite(doc, 1)


if __name__ == '__main__':
    for code in i18n.targets():
        with i18n.language(code):
            title = t('community.meta.title')
            desc = t('community.meta.desc')
            head = shell.head(title, desc, suffix='', canonical=CANONICAL, up=UP, link=LINK)
            og = ('<meta property="og:type" content="website">\n'
                  '<meta property="og:title" content="' + title + '">\n'
                  '<meta property="og:description" content="' + desc + '">\n'
                  '<meta property="og:url" content="' + i18n.url('community/') + '">\n'
                  '<meta property="og:site_name" content="Safe House Insurance">\n') + ld()
            head = head.replace('</head>', og + '</head>', 1)
            out = rewrite(head + body() + shell.footer())
            path = i18n.write('community/index.html', out)
            print(os.path.relpath(path, i18n.ROOT), len(out), 'bytes')
