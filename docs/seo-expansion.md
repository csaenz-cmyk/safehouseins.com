# SEO expansion (December 2026)

What was added on `staging/seo-expansion`, how it was checked, and what is
still open. Rules for adding a landing page are in `CLAUDE.md` and in the
docstring of `tools/landings_data.py`.

## Stage 1: what exists

Thirty pages, each in English and Spanish (60 URLs).

- Hubs: `/texas/`, `/new-mexico/`, `/texas/el-paso/`, `/new-mexico/las-cruces/`,
  `/business-insurance/`.
- El Paso: `cheap-car-insurance`, `fort-bliss-car-insurance`, `sr-22-insurance`,
  `home-insurance`, `renters-insurance`, `commercial-auto-insurance`,
  `motorcycle-insurance`, `mexico-auto-insurance`, `business-insurance`, all
  under `/texas/el-paso/`.
- Business lines under `/business-insurance/`: `general-liability`,
  `business-owners-policy`, `trucking-insurance`, `workers-compensation`,
  `professional-liability`, `commercial-property`.
- `/mobile-home-insurance/`.
- Guides under `/learn/`: `low-down-payment-car-insurance`,
  `same-day-car-insurance`, `first-time-car-insurance`,
  `car-insurance-for-international-drivers`, `high-risk-car-insurance`,
  `car-insurance-after-an-accident`, `car-insurance-after-a-ticket`,
  `car-insurance-for-seniors`, `adding-a-teen-driver`.
- `/llms.txt`.

No existing URL, title, description or copy changed. Existing pages gained
links to the new ones, and every guide gained BreadcrumbList structured data.

## Stage 1 audit, on the deployed Cloudflare preview

Checked on `https://staging-seo-expansion.safehouse-site.pages.dev`,
15 December 2026, commit `33c2ba48`.

| Check | Result |
| --- | --- |
| The 60 URLs answer 200 | 60 of 60 |
| Canonical points to `www.safehouseins.com`, own path | 60 of 60 |
| hreflang en / es / x-default | 60 of 60 |
| Each URL is in `sitemap.xml`; no `pages.dev` address in it | 60 of 60 |
| `X-Robots-Tag: noindex` on the preview | 60 of 60 |
| No `noindex` in the pages' own HTML | 60 of 60 |
| Quote and call buttons, 1440 and 390 px | 120 of 120 land on the form with the product chosen, or offer call and text |
| Screenshots, desktop and phone | 124 loads, no sideways scroll, broken image or script error |
| `validate` workflow | passed |
| Links | 769 pages, 76,365 links, 0 broken |

### Why the Staging protection cannot reach Live

The `noindex` on a preview is a response header Cloudflare Pages adds to every
`*.pages.dev` address. It is not in `_headers`, not in a Function and not in any
page, so nothing in the repository carries it to `www.safehouseins.com`. Checked
on Live the same day: the home page, `/learn/` and `/es/auto-insurance` send no
`X-Robots-Tag`.

### Not measured in stage 1

Core Web Vitals of real users do not exist for pages that have never been
public. Laboratory numbers are in the stage 2 section.

## Stage 2 (15 December 2026): navigation, request form, audits

Restore point before it: commit `46b1c880`.

**Navigation.** The menu's Insurance types column gained Business and Mobile
home, and a third column, "Where we insure", holds Texas, New Mexico and El
Paso (`tools/menu.py`; no menu CSS changed). The footer gained "All insurance
in Texas / New Mexico" and two product links (`tools/shell.py`). Each product
page's "also" grid links the landing pages for its line (`LANDINGS` in
`tools/genproduct.py`); the two state car-insurance hubs link `/texas/` and
`/new-mexico/` in their text.

**Request form.** `/request` and `/es/request`, for the eight lines the quote
form does not ask about. See "The request form" in `docs/quote-requests.md`.
Ten landing pages that offered only a phone number, or sent a trucking or
mobile-home visitor into the car/home quote form, now open it on their line.

**What the audits found and what was changed.**

| Finding | Where | Fix |
| --- | --- | --- |
| `?line=` opened the form with a script error (`TS` used before it was set) | `genrequest.py` | declared first; `tools/requestbrowser.js` covers it |
| A field's error cleared on blur, moved the page and ate the click on Send | `genrequest.py` | clears on input/change instead |
| CLS 0.128 on `/es/texas/el-paso/mexico-auto-insurance/` (desktop, lab); 12 of 60 pages re-wrapped when Figtree arrived | `genguides.py` | width-matched fallback face, column widths in em not ch; 0 of 60 re-wrap, CLS 0.004 |
| `/texas/el-paso/` was titled "Insurance Agency in El Paso, TX", the homepage's own search | `landings.json` | retitled as a guide by need |
| No link from the state car hubs, two blog articles and one guide to the new page on the same subject | `gencities.py`, `genblog.py`, `genguides.py`, one article's front matter | added |
| "Ready in minutes", "no company offers zero down", "an annual policy costs less" | `landings.json`, `guides.json`, both languages | reworded to what the agency itself does and can back |
| No statement of who wrote a page or how to check the licence | `genguides.who()` | block on the 21 landing pages and the 9 new guides; `dateModified` in their JSON-LD |

**Cannibalisation, by intent.** `title + h1` of every new page was compared
with all 735 indexable pages in each language. No duplicate title or H1. The
pairs that share a head term are a product page and the articles that explain
it (general liability, commercial property, mobile home, BOP, professional
liability), or a city-and-need page and the general city page; each pair now
links both ways, the general page staying the general one.

**Measured on the Cloudflare preview** (`staging-seo-expansion`), commit
`a435f1b1`: 60/60 new URLs answer 200 with `x-robots-tag: noindex` (added by
Cloudflare to every `*.pages.dev` preview; it is in no file of this
repository, so it cannot reach Live — Live answers without it), canonical on
www, hreflang en/es/x-default, all in the sitemap (750 URLs, none on
pages.dev); 120 call-to-action clicks land on the right form with the right
line or type; Lighthouse (lab, 9 pages × 2) performance 94–100, best practices
100, accessibility 94–95 (the same two site-wide findings as on the existing
pages: one colour contrast, one heading order), SEO 69 only because the
preview is noindex. **No field data exists**: the pages are unpublished, and
the PageSpeed API refused the Live origin without an API key (quota).

**Not built, on purpose.** Las Cruces, Horizon City, Socorro, San Elizario,
Anthony, Sunland Park, Midland and Odessa already have a page each under
`/car-insurance/<state>/<city>/`, and Las Cruces has `/new-mexico/las-cruces/`.
A second page per town would be the first with the name swapped. The
state-line question (live in one state, work in the other) is answered by an
existing blog article. Midland and Odessa would need a real commercial angle
(oilfield contractors, trucking) and the agency's word that it wants that
business from El Paso.

**Still open.** Request-line requests are not copied to the AMS. The Staging
preview has no Turnstile key (Live has one). A named, licensed reviewer and
licence numbers on the page are the owner's decision (`nap.py`).

## Stage 3 — preparing for Live (December 15, 2026)

Staging only. Nothing here is on Live.

**Five more pages, each in English and Spanish** (`tools/landings_data.py`,
copy in `locales/*/landings.json`):

| Key | Address | Button |
|---|---|---|
| `ep-mexdocs` | `/texas/el-paso/car-insurance-mexican-license-matricula/` | quote form (car) |
| `ep-nonowner-sr22` | `/texas/el-paso/non-owner-sr-22-insurance/` | call and text — the quote form asks for a vehicle |
| `biz-contractors` | `/business-insurance/contractors/` | request form (`gl`) |
| `biz-coi` | `/business-insurance/certificate-of-insurance/` | request form (`gl`) |
| `biz-truck-permian` | `/business-insurance/trucking-insurance/midland-odessa/` | request form (`trucking`) |

Decisions, and why:

- **Matrícula consular and Mexican licence are one page, not two.** The same
  person asks both questions, and the answer is the difference between them:
  one is a licence, the other is identification. Two pages would have been
  the same page with a word swapped.
- **Each page links to the guide or article on its subject instead of
  repeating it**: the non-owner guide explains the product, the El Paso page is
  about the SR-22 filing with no car; the contractors article explains general
  liability, the page starts from the contract. The contractors page is titled
  "Contractors Insurance…" so it does not compete with the article
  "General Liability Insurance for Texas Contractors".
- **The Midland and Odessa page says, in its first sentence and first
  question, that there is no office there.** Service is from El Paso.
- **No page for oilfield contractors.** The request was conditional on
  verifying access to those markets; nothing in `carriers.py` or
  `genabout.EXTRA` confirms a specialty oilfield market. The trucking page
  says plainly that some oilfield work needs companies the agency may not
  represent. Build the page when the owner names the market.
- Facts come from Texas DPS, the Texas statutes, TDI, TxDMV and New Mexico MVD
  pages read on the day; the list of what was left out for lack of an official
  source is in the stage 3 report. That companies still accept a Mexican licence
  and a matrícula as the page says ("some of the companies we work with") was
  **confirmed by the owner on December 16, 2026**. The federal trucking minimums
  (49 CFR 387.9) could not be re-read from this machine, so the pages name the
  rule without figures.

**Also in stage 3:** where a request came from and conversion events
(`docs/analytics.md`), the eight request lines end to end and the AMS proposal
(`docs/ams-request-lines.md`, `docs/ams-request-lines.patch`), and a contrast
fix on the two blocks the expansion itself added (`.who`, `.srcs` titles:
`#5C7AA8` → `#52709E`).

**Accessibility notices left as they are, on purpose** — they belong to the
existing design, on every page, and changing them changes pages already on
Live: the footer disclaimer (`#8A99AE`, 2.8:1; would need about `#67768D`), the
blue section labels (`#1666ED` on `#E8F1FE`, 4.44:1; `#1260E6` passes and is
barely distinguishable), small grey captions on cards (`#7C8BA4`, `#8B9AB2`),
and the footer's column titles being `<h5>` (a tag change with the same look
would clear the heading-order notice). All four can be fixed without changing
the identity; they need the owner's yes because they touch existing pages.
