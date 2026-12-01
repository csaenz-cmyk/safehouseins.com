# SEO backlog

Improvements found while checking something else, written down so they are
decided on their own merits instead of riding along with an unrelated change.
Each entry says what was measured, what it would touch and why it waits.

---

## Logo and city-header images without width/height

**Status:** open — deliberately not done (owner's decision, 1 December 2026).

**What `tools/seocheck.py` reports.** "image with no width/height — causes
layout shift" (P1), on about 600 pages, Live included. The check looks only for
the two HTML attributes; it cannot see CSS.

**What triggers it.**

| Image | Where | Pages |
| --- | --- | --- |
| `assets/safehouse-logo.png` in the shared footer (`div.fend`) | `tools/shell.py`, and the hand-kept pages' own footers | nearly all |
| The same logo in some headers (home page hero, city pages) | `index.html`, `tools/citykit.py` / `gencities.py` | home, cities |
| `assets/cities/texas.webp` city header art | city pages | ~170 |
| `assets/safehouse-heart.png` small hearts | `index.html` | home |

On the blog the footer logo is the only one: every article photo, card image
and the header logo already carry their dimensions.

**What was measured (30 November 2026).** Cumulative Layout Shift in Chromium,
images delayed 700 ms on purpose, scrolling the whole page, at 1440 and 390 px:

| Page | 1440 px | 390 px |
| --- | --- | --- |
| New blog article (Staging) | 0.000 | 0.000 |
| Blog index (Staging) | 0.000 | 0.000 |
| Home (Live) | 0.001 | 0.021 |
| El Paso city page (Live) | 0.001 | 0.001 |
| `/blog/what-is-sr22-texas/` (Live) | 0.000 | 0.014 |

Google's "good" threshold is 0.1. The shifts that do occur come from text and
web fonts, not from these images: the footer logo sits in a box whose height is
fixed in CSS (`footer .logo{height:28px}`), so its space is reserved before it
loads. Indexing, Google Images (logos are not content) and link previews
(`og:image`, a separate file) are not affected.

**The fix, when it is wanted.** Add `width` and `height` matching the file's
1000×400 ratio (e.g. `width="70" height="28"` in the footer, the header sizes
where they apply), and `width`/`height` to the city header art. CSS keeps the
displayed size. It touches the shared footer, the city template and the
hand-kept pages — effectively every page — so it is its own change: run the
whole rebuild, compare `seocheck.py` before and after (the P1 count should fall
by the number of pages fixed) and look at header and footer at 1440, 960 and
390 px.

**Why it waits.** No measurable problem today; a site-wide change to remove a
warning is not worth mixing into a content release.
