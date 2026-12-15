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
