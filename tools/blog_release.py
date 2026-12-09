#!/usr/bin/env python3
"""Build a blog release: a branch from Live that carries only the articles
authorized to go live.

Dating an article is not enough to keep it off Live: every article file in a
branch is generated, listed, filed under its category, put in the sitemap and
offered as a recommendation. So a release starts from Live, where none of the
pending articles exist, and brings in only the authorized ones. An article
that is not brought in does not exist on that branch at all.

    git fetch origin
    git checkout -b staging/blog-release-<name> origin/live
    # the first time, Live does not have this script yet: take it from the source
    git show origin/staging/blog-integracion:tools/blog_release.py > /tmp/blog_release.py
    python3 /tmp/blog_release.py --source origin/staging/blog-integracion \\
        --collections guias,comercial --dry-run      # what would happen
    python3 /tmp/blog_release.py --source origin/staging/blog-integracion \\
        --collections guias,comercial                 # do it
    (once it is on Live: python3 tools/blog_release.py ...)

It works on the repository it is run from (the current directory), wherever
the script file itself is.
    (then the rebuild in CLAUDE.md, the checks, commit, push; publishing to
     Live is the owner's decision, from the site panel)

Selection, all explicit (nothing happens without one):
  --collections NAME[,NAME]   names in tools/blog_collections.json
  --articles SLUG[,SLUG]      single articles, alone or added to collections
  --date YYYY-MM-DD           the publication day; default today in El Paso
  --dry-run                   check and list, change nothing

What it brings from --source (the branch where the collections were
integrated and reviewed):
  * the blog's machinery: its generator, rules, words, sitemap dating and
    checks (MACHINERY below), and the Spanish review record of the blog's
    words;
  * each selected article, English and Spanish, and its picture's four files.
Then it dates the selected articles, as tools/blog_publish.py does - only those.

It refuses, before changing anything:
  * a draft or sample (the discarded HNOA article of Specialized Guides is a
    draft) - it is never published by any selection;
  * an article without its Spanish file, or whose picture is missing;
  * a link in a selected article's text to a blog article that would not be
    on the branch (one not on Live and not selected);
  * a --source that does not contain Live as it is now (its machinery would
    undo whatever reached Live since), or a branch that is not based on Live.
A `related:` article that is not on the branch is not an error: the article
recommends others of its category instead. It is listed for review.
"""
import json
import os
import re
import subprocess
import sys

import datetime

# The repository this is run in, not the one the script file sits in.
ROOT = subprocess.run(['git', 'rev-parse', '--show-toplevel'], capture_output=True,
                      text=True).stdout.strip() or os.getcwd()
TZ = 'America/Denver'   # El Paso, Texas - the same day as tools/blog_publish.py


def el_paso_today():
    from zoneinfo import ZoneInfo
    return datetime.datetime.now(ZoneInfo(TZ)).date().isoformat()


def date_pending(path, day):
    """pending -> day in one English article (the Spanish takes its dates).
    Returns True if it was pending."""
    text = open(path, encoding='utf-8').read()
    head, body = text.split('\n---\n', 1)
    new = re.sub(r'^(published|updated): pending\s*$', lambda m: '%s: %s' % (m.group(1), day), head, flags=re.M)
    if new == head:
        return False
    open(path, 'w', encoding='utf-8').write(new + '\n---\n' + body)
    return True

LIVE = 'origin/live'
# The blog's own code, words and records. Nothing else on the site.
MACHINERY = [
    'tools/genblog.py', 'tools/blog_data.py', 'tools/blog_publish.py',
    'tools/blog_release.py', 'tools/blog_collections.json',
    'tools/gensitemap.py', 'tools/blog_lastmod.json', 'tools/blog_first_edition.json',
    'tools/blogbrowser.js', 'tools/i18ncheck.py',
    'locales/en/blog.json', 'locales/es/blog.json',
    'docs/blog.md', 'docs/blog-pending-images.md',
]
LOCK = 'locales/es.lock.json'
IMAGE_VARIANTS = ('.webp', '-800.webp', '.jpg', '.png')


def git(*args, binary=False):
    r = subprocess.run(['git'] + list(args), cwd=ROOT, capture_output=True)
    if r.returncode:
        raise RuntimeError('git %s: %s' % (' '.join(args), r.stderr.decode().strip()))
    return r.stdout if binary else r.stdout.decode()


def exists(ref, path):
    return subprocess.run(['git', 'cat-file', '-e', '%s:%s' % (ref, path)], cwd=ROOT,
                          capture_output=True).returncode == 0


def front(text):
    head = text.split('\n---\n', 1)[0]
    return {m.group(1): m.group(2).strip() for m in re.finditer(r'(?m)^([a-z_]+):\s*(.*)$', head)}, text


def arg(argv, flag):
    return [x.strip() for x in argv[argv.index(flag) + 1].split(',') if x.strip()] if flag in argv else None


def main(argv):
    if '--source' not in argv:
        print('--source <ref> is required (the integration branch, e.g. origin/staging/blog-integracion)')
        return 2
    src = argv[argv.index('--source') + 1]
    cols, arts = arg(argv, '--collections'), arg(argv, '--articles')
    if not cols and not arts:
        print(__doc__.split('Selection, all explicit')[0].strip())
        print('\nNothing done: name the --collections and/or --articles to release.')
        return 2
    dry = '--dry-run' in argv
    day = argv[argv.index('--date') + 1] if '--date' in argv else el_paso_today()
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', day):
        print('--date must be YYYY-MM-DD')
        return 2
    errors, notes = [], []

    # ---- where we are ----
    branch = git('rev-parse', '--abbrev-ref', 'HEAD').strip()
    if branch == 'live' or not branch.startswith('staging/'):
        errors.append('run this on a staging/<name> release branch, not "%s"' % branch)
    if git('status', '--porcelain').strip():
        errors.append('the working tree has uncommitted changes')
    for ref, what in ((src, '--source'), ('HEAD', 'this branch')):
        if subprocess.run(['git', 'merge-base', '--is-ancestor', LIVE, ref], cwd=ROOT).returncode:
            errors.append('%s does not contain %s as it is now: bring Live into it first' % (what, LIVE))

    # ---- what is asked for ----
    known = json.loads(git('show', '%s:tools/blog_collections.json' % src))
    known = {k: v for k, v in known.items() if not k.startswith('_')}
    selected = []
    for c in cols or []:
        if c not in known:
            errors.append('no collection "%s" in %s (known: %s)' % (c, src, ', '.join(sorted(known))))
        else:
            selected += known[c]
    selected += arts or []
    selected = sorted(set(selected))

    on_live = {f.split('/')[-1][:-3] for f in git('ls-tree', '--name-only', LIVE, 'locales/en/blog/').split()
               if f.endswith('.md')}
    release = on_live | set(selected)
    plan = []          # (path, bytes)
    for s in selected:
        en_path, es_path = 'locales/en/blog/%s.md' % s, 'locales/es/blog/%s.md' % s
        if not exists(src, en_path):
            errors.append('%s: not in %s' % (s, src))
            continue
        meta, text = front(git('show', '%s:%s' % (src, en_path)))
        if meta.get('status') != 'published':
            errors.append('%s: status "%s" - a draft or sample is never released' % (s, meta.get('status')))
            continue
        if not exists(src, es_path):
            errors.append('%s: no Spanish file - English and Spanish are released together' % s)
            continue
        es_text = git('show', '%s:%s' % (src, es_path))
        plan += [(en_path, text.encode('utf-8')), (es_path, es_text.encode('utf-8'))]
        if meta.get('image'):
            base = 'assets/' + meta['image'][:-len('.webp')]
            found = [base + v for v in IMAGE_VARIANTS if exists(src, base + v)]
            if base + '.webp' not in found:
                errors.append('%s: picture %s.webp missing in %s' % (s, base, src))
            plan += [(f, git('show', '%s:%s' % (src, f), binary=True)) for f in found]
        for body in (text.split('\n---\n', 1)[-1], es_text.split('\n---\n', 1)[-1]):
            for target in re.findall(r'\]\((?:https://www\.safehouseins\.com)?(?:/es)?/blog/([a-z0-9-]+)/', body):
                if target not in release:
                    errors.append('%s links to /blog/%s/, which would not be on the branch' % (s, target))
        for r in [x.strip() for x in meta.get('related', '').split(',') if x.strip()]:
            if r not in release:
                notes.append('%s: related "%s" is not in this release - its category stands in' % (s, r))

    print('Release from %s on %s, dated %s (El Paso)%s' % (src, branch, day, ' - DRY RUN' if dry else ''))
    print('  collections: %s' % (', '.join(cols) if cols else '-'))
    print('  articles:    %d selected, English and Spanish (%d files with pictures)' % (len(selected), len(plan)))
    left_out = sorted(s for c, ss in known.items() for s in ss if s not in selected)
    print('  left out:    %d articles of the other collections, which will not exist on this branch' % len(left_out))
    for n in notes:
        print('  note: ' + n)
    if errors:
        print('\nNOT RELEASED:')
        for e in errors:
            print('  - ' + e)
        return 1
    for s in selected:
        print('  + %s' % s)
    if dry:
        print('\nDry run: nothing changed.')
        return 0

    # ---- do it ----
    for path in MACHINERY:
        if exists(src, path):
            data = git('show', '%s:%s' % (src, path), binary=True)
            os.makedirs(os.path.dirname(os.path.join(ROOT, path)), exist_ok=True)
            open(os.path.join(ROOT, path), 'wb').write(data)
    # The Spanish review record: this branch's, with the blog's entries
    # taken from the source (the blog's words come from there too).
    mine = json.loads(open(os.path.join(ROOT, LOCK), encoding='utf-8').read())
    theirs = json.loads(git('show', '%s:%s' % (src, LOCK)))
    mine = {k: v for k, v in mine.items() if not k.startswith('blog.')}
    mine.update({k: v for k, v in theirs.items() if k.startswith('blog.')})
    with open(os.path.join(ROOT, LOCK), 'w', encoding='utf-8') as fh:
        json.dump(mine, fh, indent=0, sort_keys=True)
    for path, data in plan:
        os.makedirs(os.path.dirname(os.path.join(ROOT, path)), exist_ok=True)
        open(os.path.join(ROOT, path), 'wb').write(data)
    dated = [s for s in selected if date_pending(os.path.join(ROOT, 'locales', 'en', 'blog', s + '.md'), day)]
    print('\n%d article(s) brought in; %d dated %s (the others already had their date).'
          % (len(selected), len(dated), day))
    print('Now: the rebuild in CLAUDE.md, the checks, commit and push. Not Live.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
