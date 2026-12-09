#!/usr/bin/env python3
"""Date the blog articles authorized to go live, and only those.

An article that has not reached Live yet says `published: pending` (and
`updated: pending`) in locales/en/blog/<slug>.md, and its pages show no date.
The Spanish file carries no dates of its own: it takes the English file's, so
dating the English file dates both languages.

Nothing is dated without an explicit selection. Run without one, this prints
how to use it and changes nothing:

    python3 tools/blog_publish.py --collections guias,comercial --dry-run
    python3 tools/blog_publish.py --collections guias,comercial
    python3 tools/blog_publish.py --articles slug-one,slug-two
    python3 tools/blog_publish.py --all-pending          # every pending article
    python3 tools/blog_publish.py ... --date 2026-12-01  # instead of today

Collections are the names in tools/blog_collections.json. A draft or a
sample is never dated, whatever the selection; an article already dated is
never touched. On a release branch this is run by tools/blog_release.py, which
also decides which articles exist there at all (docs/blog.md, "Publishing").

and before any version is published:

    python3 tools/blog_publish.py --check    # exit 1 if anything is pending

"Today" is the calendar day in El Paso, Texas (America/Denver — El Paso keeps
Mountain Time), not the server's UTC day: an approval at 7 pm in El Paso is
already tomorrow in UTC. Both dates get the same day — publishing is not an
update.
"""
import datetime
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLOG = os.path.join(ROOT, 'locales', 'en', 'blog')
COLLECTIONS = os.path.join(ROOT, 'tools', 'blog_collections.json')
TZ = 'America/Denver'   # El Paso, Texas

USAGE = """Nothing dated: say which articles go live.
  --collections NAME[,NAME]   collections in tools/blog_collections.json
  --articles SLUG[,SLUG]      single articles
  --all-pending               every pending article (deliberately explicit)
  --dry-run                   list what would be dated, change nothing
  --date YYYY-MM-DD           instead of today in El Paso
  --check                     exit 1 if any article is pending"""


def head_of(slug):
    return open(os.path.join(BLOG, slug + '.md'), encoding='utf-8').read().split('\n---\n', 1)[0]


def is_pending(slug):
    return re.search(r'^(published|updated): pending\s*$', head_of(slug), re.M) is not None


def status_of(slug):
    m = re.search(r'^status:\s*(\S+)', head_of(slug), re.M)
    return m.group(1) if m else ''


def all_slugs():
    return sorted(f[:-3] for f in os.listdir(BLOG) if f.endswith('.md'))


def pending_files():
    return [s + '.md' for s in all_slugs() if is_pending(s)]


def collections():
    with open(COLLECTIONS, encoding='utf-8') as fh:
        return {k: v for k, v in json.load(fh).items() if not k.startswith('_')}


def selection(argv):
    """The slugs asked for, or None when nothing was asked for. Raises
    ValueError for a name that does not exist."""
    def arg(flag):
        return [x.strip() for x in argv[argv.index(flag) + 1].split(',') if x.strip()] if flag in argv else None
    cols, arts = arg('--collections'), arg('--articles')
    if '--all-pending' in argv:
        return [s for s in all_slugs() if is_pending(s)]
    if cols is None and arts is None:
        return None
    known = collections()
    out = []
    for c in cols or []:
        if c not in known:
            raise ValueError('no collection "%s" (known: %s)' % (c, ', '.join(sorted(known))))
        out += known[c]
    for a in arts or []:
        if a not in all_slugs():
            raise ValueError('no article "%s" in locales/en/blog/' % a)
        out.append(a)
    return sorted(set(out))


def el_paso_today():
    from zoneinfo import ZoneInfo
    return datetime.datetime.now(ZoneInfo(TZ)).date().isoformat()


def date_articles(slugs, day, dry_run=False, say=print):
    """Date the pending, published-status articles among `slugs`. Returns
    (dated, skipped) where skipped is [(slug, reason)]."""
    dated, skipped = [], []
    for s in slugs:
        st = status_of(s)
        if st != 'published':
            skipped.append((s, 'status %s: never published' % st))
        elif not is_pending(s):
            skipped.append((s, 'already dated: left as it is'))
        else:
            dated.append(s)
    for s in dated:
        if not dry_run:
            p = os.path.join(BLOG, s + '.md')
            text = open(p, encoding='utf-8').read()
            head, body = text.split('\n---\n', 1)
            head = re.sub(r'^(published|updated): pending\s*$',
                          lambda m: '%s: %s' % (m.group(1), day), head, flags=re.M)
            open(p, 'w', encoding='utf-8').write(head + '\n---\n' + body)
        say('%s  %s%s' % (day, s, '  (dry run)' if dry_run else ''))
    for s, why in skipped:
        say('skip        %s — %s' % (s, why))
    return dated, skipped


def main(argv):
    if '--check' in argv:
        files = pending_files()
        if files:
            print('Pending publication date: %s' % ', '.join(files))
            print('Date them with python3 tools/blog_publish.py on the day they go live, then rebuild.')
            return 1
        print('No pending articles.')
        return 0
    try:
        slugs = selection(argv)
    except ValueError as e:
        print(e)
        return 2
    if slugs is None:
        print(USAGE)
        return 2
    day = argv[argv.index('--date') + 1] if '--date' in argv else el_paso_today()
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', day):
        print('--date must be YYYY-MM-DD')
        return 2
    dry = '--dry-run' in argv
    dated, _ = date_articles(slugs, day, dry)
    print('%d article(s) %s %s (El Paso), English and Spanish.%s'
          % (len(dated), 'would be dated' if dry else 'dated', day,
             '' if dry else ' Now run the rebuild in CLAUDE.md.'))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
