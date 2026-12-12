#!/usr/bin/env python3
"""Writes sitemap.xml and robots.txt by walking what is actually on disk.

It used to be written by the city generator, which meant running the makes
generator afterwards silently dropped 48 pages out of the sitemap. Walking the
filesystem cannot go stale that way.

    python3 tools/gensitemap.py
"""
import os, re, sys, subprocess, time

SITE = 'https://www.safehouseins.com'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Working files, mockups and dead experiments that should never be indexed.
# quote.html carries <meta name="robots" content="noindex">. A sitemap is a
# list of pages you want indexed, so listing a noindex page is a contradiction
# a crawler resolves by ignoring one of the two signals. Internal links to the
# quote form stay everywhere — this only removes it from the sitemap.
#
# The .html twins of pages that also exist as directories are excluded for the
# same reason: /privacy.html and /privacy/ are the same page, only one can be
# canonical, and the sitemap should carry only canonicals.
SKIP_ROOT = {'index-b.html', 'option-1-lemonade.html', 'jerry-1.html', 'jerry-2.html',
             'quote.html', 'privacy.html', 'sms-terms.html',
             '404.html'}
SKIP_DIRS = {'.git', 'assets', 'docs', 'tools', 'email', 'mockups', 'sms', '__pycache__'}

def canonical_of(path):
    """The URL the page itself says it is.

    Eleven root pages declare an extensionless canonical — /auto-insurance, not
    /auto-insurance.html — and this file was listing the filename. A sitemap
    that lists a URL the page says is not canonical is two contradictory
    signals, and Google resolves that by ignoring one of them. Which one is not
    up to us.

    Reading it out of the page means the two cannot drift again: change a
    canonical and the sitemap follows on the next build.
    """
    with open(path, encoding='utf-8', errors='ignore') as fh:
        head = fh.read(4096)
    m = re.search(r'<link rel="canonical" href="([^"]+)"', head)
    return m.group(1) if m else None


def noindex(path):
    with open(path, encoding='utf-8', errors='ignore') as fh:
        return re.search(r'<meta[^>]+name="robots"[^>]*noindex', fh.read(4096)) is not None


def urls():
    out = []
    # The Spanish site is the same tree under es/, so its root pages follow the
    # same rules as the English ones: the same skips, the canonical the page
    # declares. Its directories are picked up by the walk below like any other.
    for folder in ('', 'es'):
        here = os.path.join(ROOT, folder)
        if not os.path.isdir(here):
            continue
        for f in sorted(os.listdir(here)):
            if not f.endswith('.html') or f in SKIP_ROOT or re.match(r'option-\d+\.html', f):
                continue
            if noindex(os.path.join(here, f)):      # upload.html: a tool, not a page to find
                continue
            c = canonical_of(os.path.join(here, f))
            out.append(c if c else SITE + '/' + (folder + '/' if folder else '')
                       + ('' if f == 'index.html' else f))
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.')]
        if dirpath == ROOT or 'index.html' not in filenames:
            continue
        # A page that asks not to be indexed is not listed either — the same
        # contradiction as quote.html above. The Client Center's documents do,
        # while they are drafts (see CC_DRAFT in genlegal.py).
        if noindex(os.path.join(dirpath, 'index.html')):
            continue
        rel = os.path.relpath(dirpath, ROOT).replace(os.sep, '/')
        out.append(SITE + '/' + rel + '/')
    return sorted(set(out))

def blog_lastmods():
    """lastmod for blog articles: the editorial date, not the last commit.

    A blog article's page is regenerated whenever the blog's shared template,
    styles or footer change, so the git date of its HTML says "changed" when
    the article did not. For /blog/<slug>/ and /es/blog/<slug>/ only, lastmod
    is the later of:
      * the date recorded in tools/blog_lastmod.json - the lastmod each
        article already had in the published sitemap (60 URLs, December 2026),
        kept as it was;
      * the article's own `updated` date (`published` until it is updated),
        which an editor sets when the content, links or structured data
        change in a way that matters (docs/blog.md), and which
        tools/blog_publish.py sets on the day an article goes live.
    An article still `pending` (not on Live yet) has neither, and gets no
    lastmod rather than an invented one. Every other URL is unchanged: the
    git date of its file, below.
    Returns {url: date or None}.
    """
    import json
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import blog_data
    with open(os.path.join(ROOT, 'tools', 'blog_lastmod.json'), encoding='utf-8') as fh:
        recorded = json.load(fh)
    out = {}
    for code in ('en', 'es'):
        for p in blog_data.visible(code):
            if p['status'] != 'published':
                continue
            url = SITE + ('/es' if code == 'es' else '') + '/blog/' + p['slug'] + '/'
            upd = p['updated'] if code == 'en' else (p[code].get('updated') or p['updated'])
            dates = [d for d in (recorded.get(url), None if upd == blog_data.PENDING else str(upd)) if d]
            out[url] = max(dates) if dates else None
    return out


if __name__ == '__main__':
    u = urls()
    BLOG = blog_lastmods()
    body = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    # lastmod from git, per file. A sitemap without it tells a crawler nothing
    # about what changed, so a fix to one city page competes for recrawl budget
    # with 203 pages that did not move.
    def lastmod(url):
        if url in BLOG:
            return BLOG[url]
        rel = url.replace(SITE, '').lstrip('/')
        f = os.path.join(ROOT, rel if rel.endswith('.html')
                         else os.path.join(rel, 'index.html') if rel else 'index.html')
        # An extensionless canonical (/auto-insurance) is served from the
        # .html file beside it.
        if not os.path.exists(f) and rel and os.path.exists(os.path.join(ROOT, rel + '.html')):
            f = os.path.join(ROOT, rel + '.html')
        if not os.path.exists(f):
            return None
        try:
            out = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', f],
                                 cwd=ROOT, capture_output=True, text=True, timeout=10)
            d = out.stdout.strip()
            if d:
                return d
        except Exception:
            pass
        return time.strftime('%Y-%m-%d', time.gmtime(os.path.getmtime(f)))

    body += ['  <url><loc>' + x + '</loc>'
             + ('<lastmod>' + (lastmod(x) or '') + '</lastmod>' if lastmod(x) else '')
             + '</url>' for x in u]
    body.append('</urlset>')
    open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(body) + '\n')
    # robots.txt is hand-maintained now — it carries the development-path
    # disallows and the AI-crawler policy, and regenerating it from two lines
    # here silently threw all of that away every time the sitemap was rebuilt.
    if not os.path.exists(os.path.join(ROOT, 'robots.txt')):
        open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8').write(
            'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n')
    print(str(len(u)) + ' urls in sitemap.xml')
    for x in u[:4]:
        print('   ', x)
    print('    ...')
