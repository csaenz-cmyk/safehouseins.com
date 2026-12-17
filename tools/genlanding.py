#!/usr/bin/env python3
"""Builds the landing pages that sit beside the guides and the city pages.

    python3 tools/genlanding.py && python3 tools/gensitemap.py

    texas/index.html, new-mexico/index.html        one hub per state
    texas/el-paso/index.html                       one hub per city we can
                                                   write something true about
    texas/el-paso/<need>/index.html                a product or a need, in one city
    business-insurance/<line>/index.html           a commercial line, both states
    mobile-home-insurance/index.html               a product the blog explains
                                                   and no page sold

Which pages exist, where, and what each links to is tools/landings_data.py. The
words are locales/<lang>/landings.json — English and Spanish, same shape.

WHY THIS IS ITS OWN TREE

car-insurance/ belongs to gencities.py and genmakes.py, /learn/ to
genguides.py and /blog/ to genblog.py. A fourth generator writing into any of
them is one slug collision from somebody's page disappearing on a rebuild, so
these pages live in directories nothing else writes: a state, then a city,
then the product or the need. That is also the shape that scales — a new city
or a new state is a row of data plus its own copy, and no page is ever made by
swapping a place name into somebody else's paragraph (see RULES in
landings_data.py).

The layout is the guides' layout on purpose (genguides.chrome, .art, .key,
.gfaq, .gcta): one reading column, the takeaways box, the questions, the call
to action. What this adds: two buttons under the headline, a list of official
sources, card grids for the hubs, and structured data for a service in a place.
"""
import html, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blog_data, genguides, i18n, landings_data, menu, nap, shell

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = landings_data.PAGES
BY_KEY = {p['key']: p for p in PAGES}
BY_PATH = {p['path']: p for p in PAGES}

t = i18n.t
strip_tags = genguides.strip_tags


def words(p):
    return i18n.get('landings.items.' + p['key'])


# ------------------------------------------------------------------ css ---
# After the guides' sheet. None of these sets a background on a .petal block,
# so the rule about petals going last still holds.
EXTRA_CSS = """
  /* ---- the two buttons under the headline ---- */
  .hact{margin-top:24px;display:flex;flex-wrap:wrap;gap:12px}
  .hact a{border-radius:99px;padding:15px 26px;font-size:16px;font-weight:800;
      text-align:center;text-wrap:balance}
  .hact .p{color:#fff;background:linear-gradient(120deg,#0A2AA8,var(--pblue) 60%,var(--pcyan));
      box-shadow:0 18px 34px -22px rgba(22,102,237,.9)}
  .hact .s{color:var(--pblue);background:#fff;border:1.5px solid #C6D8F5}
  @media(max-width:520px){ .hact a{flex:1 1 100%} }
  .hnote{margin-top:14px;font-size:13.5px;line-height:1.55;color:#5A6B85;font-weight:600}
  .art p a,.art li a,.gfaq .q p a,.srcs a{color:var(--pblue);font-weight:700;
      text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px}
  /* ---- official sources ---- */
  .srcs{margin-top:40px;border-top:1px solid var(--pline);padding-top:24px}
  .srcs b.t{display:block;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;
      font-weight:900;color:#52709E;margin-bottom:12px}
  .srcs ul{list-style:none;display:grid;gap:8px}
  .srcs li{font-size:14.5px;line-height:1.55;color:#4A5A74;font-weight:500}
  .srcs p{margin-top:14px;font-size:13.5px;line-height:1.6;color:#5A6B85;font-weight:500}
  /* ---- hubs: a few card grids in the wide column ---- */
  body.hub-page .art,body.hub-page .gfaq,body.hub-page .gcta{max-width:820px}
  .hubs{padding:48px 0 0}
  .hubs .hsec{margin-top:48px}
  .hubs .hsec:first-child{margin-top:0}
  .office{margin-top:40px;border:1.5px solid var(--pline);border-radius:20px;padding:24px 22px;
      background:#fff;max-width:820px}
  .office b{display:block;font-size:17px;font-weight:800;color:var(--pnavy)}
  .office p{margin-top:8px;font-size:15.5px;line-height:1.65;color:#4A5A74;font-weight:500}
  .office a{color:var(--pblue);font-weight:800}
"""


def e(s):
    return html.escape(str(s), quote=False)


# ---------------------------------------------------------------- links ---
_HREF = re.compile(r'href="/(?!/)')


def local(markup, up):
    """Copy links to another page as href="/learn/x/". From a page three
    directories down that has to be ../../../learn/x/ — and relative, so the
    Spanish page links to the Spanish one."""
    return _HREF.sub('href="' + up, markup)


_posts = {}


def post(slug):
    code = i18n.lang()
    if code not in _posts:
        _posts[code] = {p['slug']: p for p in blog_data.visible(code)}
    if slug not in _posts[code]:
        raise KeyError('landings: no blog article %r in %s' % (slug, code))
    return _posts[code][slug]


def resolve(ref):
    """A link by reference -> (path from the root, title, one line).

    L:key   another landing page        G:slug  a guide under /learn/
    B:slug  a blog article              X:id    any other page: its path is
                                                landings_data.EXTRA, its words
                                                landings.links.<id>
    """
    kind, _, name = ref.partition(':')
    if kind == 'L':
        p = BY_KEY[name]
        w = words(p)
        return p['path'], w['nav'], w['card']
    if kind == 'G':
        return ('learn/%s/' % name, t('guides.items.%s.nav' % name),
                t('guides.items.%s.card' % name))
    if kind == 'B':
        w = post(name)[i18n.lang()]
        return 'blog/%s/' % name, w['title'], w['description']
    if kind == 'X':
        return (landings_data.EXTRA[name], t('landings.links.%s.t' % name),
                t('landings.links.%s.d' % name))
    raise ValueError('landings: bad link reference %r' % ref)


def trail(p):
    """Home, then every landing page above this one, then this one."""
    out = [('index.html', t('common.home'))]
    for ref in p.get('crumbs', ()):
        path, title, _ = resolve(ref)
        out.append((path, title))
    parts = p['path'].strip('/').split('/')
    for i in range(1, len(parts)):
        above = '/'.join(parts[:i]) + '/'
        if above in BY_PATH:
            out.append((above, words(BY_PATH[above])['nav']))
    return out


def crumbs(p, up):
    return ('      <nav class="crumbs" aria-label="' + t('guides.ui.breadcrumb') + '">'
            + ' <i>/</i> '.join('<a href="%s%s">%s</a>' % (up, path, label)
                                for path, label in trail(p))
            + '</nav>\n')


# ------------------------------------------------------------- the parts ---
# A page's `request` line that is now a coverage of the questionnaire on
# /quote (tools/bizquote_data.py), and where it opens. An empty `request` (the
# business hub, El Paso business) opens the questionnaire with nothing ticked.
BIZ_QUOTE = {'gl': 'business&cov=gl', 'bop': 'business&cov=bop', 'wc': 'business&cov=wc',
             'pl': 'business&cov=pl', 'property': 'business&cov=property',
             'trucking': 'commercial&cov=trucking'}


def actions(p, up, cls='hact'):
    """Quote and call. A business page opens the business questionnaire on
    /quote with its coverage ticked; a page whose product the quote form does
    not ask about (Mexico, mobile homes) opens the short request form on its
    own line instead, because a button that drops
    somebody on a picker without their product is a dead end. Call and text
    is what is left for a page with neither."""
    call = ('<a class="%s" href="tel:' + nap.CALL_E164 + '">'
            + t('guides.ui.cta.call', call=nap.CALL) + '</a>')
    if p.get('quote'):
        return ('<a class="p" href="' + up + 'quote.html?type=' + p['quote'] + '">'
                + t('guides.ui.cta.quote') + '</a>' + call % 's')
    if p.get('request') is not None and (p['request'] in BIZ_QUOTE or not p['request']):
        # Business coverages and trucking: the business questionnaire on
        # /quote, opened with this page's coverage ticked. Still labelled as a
        # request — an agent prices these, company by company.
        q = BIZ_QUOTE.get(p['request'], 'business')
        return ('<a class="p" href="' + up + 'quote.html?type=' + q.replace('&', '&amp;') + '">'
                + t('landings.ui.request') + '</a>' + call % 's')
    if p.get('request') is not None:
        # The short request form (tools/genrequest.py), opened on this line.
        return ('<a class="p" href="' + up + 'request.html'
                + ('?line=' + p['request'] if p['request'] else '') + '">'
                + t('landings.ui.request') + '</a>' + call % 's')
    return (call % 'p' + '<a class="s" href="sms:' + nap.TEXT_E164 + '">'
            + t('guides.ui.cta.text', text=nap.TEXT) + '</a>')


def closing(p, w, up):
    head, body = w.get('cta') or (t('guides.ui.cta.h2'), t('guides.ui.cta.p'))
    return ('  <div class="gcta">\n    <h2>' + head + '</h2>\n    <p>' + body + '</p>\n'
            '    <div class="row">' + actions(p, up) + '</div>\n  </div>\n\n')


def body_blocks(w, up):
    out = []
    for head, parts in w.get('body', []):
        ps = []
        for part in parts:
            if isinstance(part, dict):
                (kind, value), = part.items()
                ps.append((kind, value))
            else:
                ps.append(part)
        out.append(genguides.block((head, ps)))
    return local(''.join(out), up)


def takeaways(w):
    if not w.get('key'):
        return ''
    return ('    <div class="key">\n      <b class="t">' + t('guides.ui.takeaway')
            + '</b>\n      <ul>'
            + ''.join('<li><span class="tk">' + genguides.TICK + '</span><span>' + k
                      + '</span></li>' for k in w['key'])
            + '</ul>\n    </div>\n')


def sources(p):
    """Where the facts on the page come from: the regulator, the statute, the
    agency that runs the programme. Outbound, nofollow-free, in a new tab —
    a page that states a legal minimum and cannot say who set it is asking to
    be taken on trust."""
    ids = p.get('sources') or ()
    if not ids:
        return ''
    return ('    <div class="srcs">\n      <b class="t">' + t('landings.ui.sources') + '</b>\n      <ul>'
            + ''.join('<li><a href="%s" target="_blank" rel="noopener">%s</a></li>'
                      % (html.escape(landings_data.SOURCES[i]), t('landings.sources.' + i))
                      for i in ids)
            + '</ul>\n      <p>' + t('landings.ui.sourcesNote') + '</p>\n    </div>\n')


def faq(w, up):
    if not w.get('faq'):
        return ''
    return ('  <section class="gfaq petal2" aria-labelledby="gfaqh">\n'
            '    <h2 id="gfaqh">' + t('guides.ui.faqH2') + '</h2>\n'
            + local(''.join('    <div class="q"><b>' + q + '</b><p>' + a + '</p></div>\n'
                            for q, a in w['faq']), up)
            + '  </section>\n\n')


def cards(refs, up, cls='mlist'):
    out = []
    for ref in refs:
        path, title, line = resolve(ref)
        if cls == 'hgrid':
            out.append('      <a href="%s%s"><b>%s</b><span>%s</span><em>%s</em></a>\n'
                       % (up, path, title, line, t('guides.ui.read')))
        else:
            out.append('      <a href="%s%s"><b>%s</b><span>%s</span></a>\n'
                       % (up, path, title, line))
    return ''.join(out)


def related(p, up):
    refs = p.get('related') or ()
    if not refs:
        return ''
    return ('  <section class="more petal1" aria-labelledby="moreh">\n'
            '    <h2 id="moreh">' + t('landings.ui.related') + '</h2>\n'
            '    <div class="mlist">\n' + cards(refs, up) + '    </div>\n  </section>\n')


def grids(p, w, up):
    """A hub's sections: a heading, a line, and the pages under it."""
    out = []
    for (head, blurb), (_, refs) in zip(w.get('sections', []), p.get('sections', [])):
        out.append('    <h2 class="hsec">' + head + '</h2>\n'
                   '    <p class="hsub2">' + blurb + '</p>\n'
                   '    <div class="hgrid">\n' + cards(refs, up, 'hgrid') + '    </div>\n')
    return '  <div class="hubs">\n' + ''.join(out) + '  </div>\n' if out else ''


def office(p):
    if not p.get('office'):
        return ''
    return ('  <div class="office">\n    <b>' + t('landings.ui.officeH') + '</b>\n'
            '    <p>' + t('landings.ui.officeP', address=nap.ADDRESS_ONE_LINE, call=nap.CALL,
                          text=nap.TEXT)
            + ' <a href="' + nap.GOOGLE_MAPS_URL + '" target="_blank" rel="noopener">'
            + t('landings.ui.officeMap') + '</a></p>\n  </div>\n')


# ----------------------------------------------------------- structured ---
def ld(obj):
    return ('<script type="application/ld+json">'
            + json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
            + '</script>\n')


def structured(p, w):
    url = i18n.url(p['path'])
    out = []
    items = trail(p)[1:] + [(p['path'], strip_tags(w['nav']))]
    seen, uniq = set(), []
    for path, label in items:
        if path not in seen:
            seen.add(path)
            uniq.append((path, label))
    out.append(ld({'@context': 'https://schema.org', '@type': 'BreadcrumbList',
                   'itemListElement': [
                       {'@type': 'ListItem', 'position': i + 1, 'name': html.unescape(strip_tags(label)),
                        'item': i18n.url(path)} for i, (path, label) in enumerate(uniq)]}))
    page = {'@type': 'CollectionPage' if p['kind'] == 'hub' else 'WebPage',
            '@id': url + '#page', 'url': url,
            'name': html.unescape(strip_tags(w['h1'])),
            'description': html.unescape(strip_tags(w['desc'])),
            'inLanguage': i18n.LD_LANG[i18n.lang()],
            'dateModified': genguides.REVIEWED_ON,
            'publisher': {'@id': nap.SITE + '/#agency'},
            'about': {'@id': nap.SITE + '/#agency'}}
    graph = [nap.agency_schema(), page]
    if p.get('service'):
        area = p.get('area')
        if area:
            served = {'@type': 'City', 'name': area[0],
                      'containedInPlace': {'@type': 'State', 'name': t('landings.states.' + area[1])}}
        else:
            served = [{'@type': 'State', 'name': t('landings.states.' + s)}
                      for s in p.get('states', ('tx', 'nm'))]
        graph.append({'@type': 'Service', '@id': url + '#service',
                      'name': html.unescape(strip_tags(w['h1'])),
                      'serviceType': html.unescape(strip_tags(t('landings.service.' + p['service']))),
                      'url': url, 'provider': {'@id': nap.SITE + '/#agency'},
                      'areaServed': served})
    out.append(ld({'@context': 'https://schema.org', '@graph': graph}))
    if w.get('faq'):
        out.append(ld({'@context': 'https://schema.org', '@type': 'FAQPage',
                       'mainEntity': [{'@type': 'Question', 'name': html.unescape(strip_tags(q)),
                                       'acceptedAnswer': {'@type': 'Answer',
                                                          'text': html.unescape(strip_tags(a))}}
                                      for q, a in w['faq']]}))
    return ''.join(out)


# ------------------------------------------------------------------ page ---
def page(p):
    w = words(p)
    depth = p['path'].count('/')
    up = '../' * depth
    head = genguides.chrome(
        up, p['path'], e(html.unescape(w['title'])) + t('guides.ui.titleSuffix'),
        html.escape(html.unescape(w['desc']), quote=True), p['path'],
        t('landings.kick.' + p['kick']), w['h1'], w['lede'], crumbs(p, up))
    head = head.replace('</style>\n</head>', EXTRA_CSS + '</style>\n</head>', 1)
    head = head.replace('<meta property="og:type" content="article">',
                        '<meta property="og:type" content="website">', 1)
    note = ('      <p class="hnote">' + w['note'] + '</p>\n') if w.get('note') else ''
    head = head.replace('    </div>\n  </header>',
                        '      <div class="hact">' + actions(p, up) + '</div>\n' + note
                        + '    </div>\n  </header>', 1)
    if p['kind'] == 'hub':
        head = head.replace('<body>', '<body class="hub-page">', 1)
    body = body_blocks(w, up)
    article = ''
    if body or w.get('key') or p.get('sources'):
        article = ('  <article class="art">\n' + body + takeaways(w) + sources(p)
                   + genguides.who() + '  </article>\n\n')
    if p['kind'] == 'hub':
        main = grids(p, w, up) + office(p) + article
    else:
        main = article + office(p)
    foot = genguides.rewrite(shell.footer().replace('</body>', menu.JS + '</body>'), depth)
    return (head + main + faq(w, up) + closing(p, w, up) + related(p, up)
            + structured(p, w) + foot)


def check():
    """Refuse what would publish quietly wrong: a link to nothing, two pages at
    one address, a page above which the breadcrumb has a gap."""
    seen = set()
    for p in PAGES:
        if p['path'] in seen:
            raise SystemExit('landings: two pages at ' + p['path'])
        seen.add(p['path'])
        if os.path.exists(os.path.join(ROOT, p['path'].rstrip('/') + '.html')):
            raise SystemExit('landings: %s is also a root page' % p['path'])
        for ref in list(p.get('related', ())) + [r for _, rs in p.get('sections', ()) for r in rs]:
            path = resolve(ref)[0]
            target = os.path.join(ROOT, path, 'index.html') if path.endswith('/') \
                else os.path.join(ROOT, path)
            if path not in BY_PATH and not os.path.exists(target):
                raise SystemExit('landings: %s links to %s, which does not exist'
                                 % (p['key'], path))


if __name__ == '__main__':
    for code in i18n.targets():
        with i18n.language(code):
            check()
            for p in PAGES:
                out = page(p)
                path = i18n.write(p['path'] + 'index.html', out)
                print('%s %d bytes' % (os.path.relpath(path, ROOT), len(out)))
            print('%d landing pages (%s). run tools/gensitemap.py' % (len(PAGES), code))
