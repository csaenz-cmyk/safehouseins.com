#!/usr/bin/env python3
"""Writes /llms.txt: a short, plain map of the site for AI assistants.

    python3 tools/genllms.py

robots.txt already lets every assistant in (see the note at its top). This is
the other half: a file that says, in a page, who the agency is, what it sells
where, and which pages answer which question — so an assistant asked "who does
SR-22 in El Paso" has something better to read than a menu.

It lists pages, never claims: no prices, no rankings, nothing a page does not
say itself. Titles come from the catalogs, so it cannot drift from the pages.
English and Spanish in one file; Spanish addresses are the same paths under
/es/.
"""
import html, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import genlanding, guides_data, i18n, landings_data, nap

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def plain(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s))).strip()


def lines(code):
    out = []
    with i18n.language(code):
        for p in landings_data.PAGES:
            w = genlanding.words(p)
            out.append('- [%s](%s): %s' % (plain(w['h1']), i18n.url(p['path']), plain(w['card'])))
        for g in guides_data.GUIDES:
            w = guides_data.localized(g)
            out.append('- [%s](%s): %s' % (plain(w['h1']), i18n.url('learn/%s/' % g['slug']),
                                           plain(w['card'])))
    return out


def build():
    hours = ', '.join('%s to %s, %s to %s' % (nap.days_of_week(d)[0], nap.days_of_week(d)[-1], o, c)
                      for d, o, c in nap.HOURS)
    doc = [
        '# ' + nap.NAME,
        '',
        '> ' + nap.license_line() + ' Office: ' + nap.ADDRESS_ONE_LINE + '. Call '
        + nap.CALL + ', text ' + nap.TEXT + ' (' + hours + ', Mountain Time). Agents work in '
        'English and Spanish. The agency compares several insurance companies; it does not '
        'publish prices, because a rate depends on the driver, the vehicle and the address.',
        '',
        '- Licensed in Texas and New Mexico only.',
        '- Sells car, home, renters, motorcycle, mobile home, commercial auto, trucking, general '
        'liability, business owners (BOP), commercial property, professional liability, '
        "workers' compensation and Mexico tourist auto insurance.",
        '- Does not sell flood, life or health insurance.',
        '- Free quotes: ' + i18n.url('quote.html', 'en').replace('.html', '') + ' (Spanish: '
        + i18n.url('quote.html', 'es').replace('.html', '') + ')',
        '- Business insurance and commercial vehicles, trucking included, are requested on the same '
        'quote page, every coverage in one request (an agent prepares the quote; no price is shown '
        'online): ' + i18n.url('quote.html', 'en').replace('.html', '') + '?type=business',
        '- Quote requests for Mexico tourist auto and mobile home insurance '
        '(an agent prepares the quote; no price is shown online): '
        + i18n.url('request.html', 'en').replace('.html', '') + ' (Spanish: '
        + i18n.url('request.html', 'es').replace('.html', '') + ')',
        '',
        '## Main pages',
        '',
        '- [Home](%s)' % i18n.url('', 'en'),
        '- [Car insurance](%s)' % i18n.url('auto-insurance', 'en'),
        '- [Home insurance](%s)' % i18n.url('home-insurance', 'en'),
        '- [Renters insurance](%s)' % i18n.url('renters-insurance', 'en'),
        '- [Motorcycle insurance](%s)' % i18n.url('motorcycle-insurance', 'en'),
        '- [Commercial and work truck insurance](%s)' % i18n.url('commercial-insurance', 'en'),
        '- [Car insurance by city, Texas](%s)' % i18n.url('car-insurance/texas/', 'en'),
        '- [Car insurance by city, New Mexico](%s)' % i18n.url('car-insurance/new-mexico/', 'en'),
        '- [Blog](%s)' % i18n.url('blog/', 'en'),
        '- [Safe House Cares: community initiatives, including the December 23, 2026 holiday giving drive](%s)' % i18n.url('community/', 'en'),
        '- [About the agency and the companies it represents](%s)' % i18n.url('about', 'en'),
        '- [Contact](%s)' % i18n.url('contact', 'en'),
        '',
        '## Pages by need (English)',
        '',
    ] + lines('en') + ['', '## Páginas por necesidad (español)', ''] + lines('es') + ['']
    return '\n'.join(doc)


if __name__ == '__main__':
    out = build()
    with open(os.path.join(ROOT, 'llms.txt'), 'w', encoding='utf-8') as fh:
        fh.write(out)
    print('llms.txt %d bytes' % len(out))
