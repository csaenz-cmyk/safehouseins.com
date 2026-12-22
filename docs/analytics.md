# Measuring conversions

**Connected December 15, 2026, on Staging:** GA4 property "Safe House
Insurance", web stream `https://www.safehouseins.com`, measurement ID
`G-LGRGZBW2NC` (`tools/nap.py` → `GA4_ID`). Every page carries it; Analytics
starts receiving data the day the version is published on Live, because the
script reports **only** from `www.safehouseins.com`.

**No Google tag existed before this** — checked in the whole repo and on 16
Live pages (home, quote form, pay, claims, ID card, lienholder, blog, guides,
cities, 404): no gtag, no Tag Manager, no Universal Analytics, no Zaraz, no
Search Console verification. So there is nothing to remove and nothing that
could double-count. If anyone later adds Google's own snippet by hand, or a
Tag Manager container, or turns on Zaraz in Cloudflare, every page view and
event would be counted twice: this script is the only tag, on purpose.

## What is measured

`assets/sh-track.js`, on every page (added by `i18n.tracking()` as pages are
written). Four events, nothing else:

| Event | When | Once per |
|---|---|---|
| `quote_start` | first answer typed or chosen in the quote form or the request form | form, per visit |
| `quote_submit` | the server confirmed the request was saved and the notice sent | request number |
| `click_to_call` | a `tel:` link pressed | press (double taps within 1.5 s count once) |
| `click_to_text` | an `sms:` link pressed | press |

Each event carries only:

| Parameter | Answers |
|---|---|
| `form` | `quote` or `request` |
| `product` | the line: `car`, `home`, `gl`, `trucking`, … |
| `link_area` | where on the page a call/text link was: header, hero, footer, body |
| `page_path`, `page_lang` | the page and its language (`en` / `es`) |
| `page_state`, `page_city` | from the address: `/texas/el-paso/…`, `/car-insurance/new-mexico/las-cruces/` |
| `origin_page`, `origin_state`, `origin_city` | the page whose button opened the form — the page that earned the conversion |
| `visit_channel` | the site's first-touch reading: paid, campaign, ai, organic, social, referral, direct |

**No personal information, by construction.** The script accepts those
parameter names and no others, values are cut to 100 characters, and nothing
typed into a field is ever read. No name, phone, email, ZIP, answer or request
number reaches Analytics; `tools/trackbrowser.js` fails if one does. An ad
click id is recorded as the platform's name only.

**No duplicates.** Each event is remembered in the tab's session storage under
its own key; a reload, a back button or a second press of Send does not count
twice. `quote_submit` fires from the server's answer, not from the button, so
a failed submit is never a conversion.

## What you asked to measure → where to read it in GA4

| You asked | In GA4 |
|---|---|
| Quote started | event `quote_start` |
| Quote request sent correctly | event `quote_submit` (mark as key event) |
| Clicks on calls | event `click_to_call` (key event) |
| Clicks on messages | event `click_to_text` (key event) |
| Product requested | dimension `product` |
| Source page | dimension `origin_page` (and `page_path` for call/text) |
| Conversions by language | dimension `page_lang` |
| Conversions by city | `origin_city` / `page_city` — the city **of the page**, not where the person is. GA4's own *City* dimension gives the visitor's location separately |
| Organic conversions | GA4's *Session default channel group = Organic Search*; `visit_channel` is a second opinion that also separates AI assistants |

Search Console answers a different question — which searches show and click
which pages — and has no conversion data; joined with GA4 (Admin → Product
links → Search Console) the two appear side by side.

## In the GA4 property — settings to finish

**Status, December 16, 2026 — done by the owner in GA4:** enhanced
measurement's *Form interactions* off; event data retention 14 months;
internal traffic rule "Oficina" (the office's IPv4 and its IPv6 /64) with the
*Internal Traffic* filter **Active**; the ten custom dimensions below
registered (scope Event); `quote_submit`, `click_to_call`, `click_to_text`
created as key events ("Create with code", no default value, once per event).
The Search Console link is made too (Dec 15: Domain property safehouseins.com
↔ web stream Safe House Insurance, 16558892304). Left for the day of
publishing: the Realtime check. Google also added `qualify_lead` and `close_convert_lead` as key events
for the "generate leads" objective; the site never sends them.

If the office's internet provider changes its address, the rule stops
matching and agents' visits count again: re-check the IP and update the rule.
Agents on mobile data are never filtered.

The steps, for reference (Admin = the gear, bottom left):

1. **Enhanced measurement** — Data streams → the web stream → the gear beside
   *Enhanced measurement*. Leave *Page views*, *Scrolls*, *Outbound clicks*,
   *File downloads* on. Turn **off**:
   - *Form interactions*: the site reports its own `quote_start` and
     `quote_submit`; Google's `form_start` / `form_submit` would be a second,
     less accurate count of the same thing, and `form_submit` fires on a press
     that the server may still refuse.
   - *Site search*: the site has no search box; left on, it treats some
     address parameters as searches.
   - Under *Page views* → advanced: *Page changes based on browser history
     events* can stay on (the site does not change pages that way).
2. **Data retention** — Data collection and modification → Data retention →
   **14 months** (the default is 2).
3. **Google signals** — Data collection → leave **off**. The script also asks
   for it off, and for no ad personalisation.
4. **Internal traffic** (optional, recommended) — Data streams → the stream →
   Configure tag settings → Show more → *Define internal traffic* → the
   office's public IP. Then Data settings → Data filters → *Internal Traffic*
   → **Active**. Without this, the agents' own visits count as customers.
5. **Redact data** — the stream already has *Email* redaction active. The
   script sends an address with every parameter removed except campaign tags,
   so query-parameter redaction is not needed; turning it on does no harm.
6. **After publishing** — Admin → Custom definitions → *Create custom
   dimension*, scope **Event**, one per name, spelled exactly: `form`,
   `product`, `link_area`, `page_lang`, `page_state`, `page_city`,
   `origin_page`, `origin_state`, `origin_city`, `visit_channel`. GA4 collects
   them either way but only shows registered ones, and only from the day they
   are registered — do this the same day.
7. **Key events** — Admin → Events, once each has arrived at least once:
   mark `quote_submit`, `click_to_call`, `click_to_text` as key events.
   `quote_start` stays a plain event (it is the top of the funnel).
8. **Search Console link** — Admin → Product links → Search Console links.
   Done Dec 15, 2026.

**Checking it on the day of publishing.** GA4 → Reports → Realtime. Open
www.safehouseins.com in a private window with no ad blocker, open a product
page with `?utm_source=prueba&utm_medium=test`, press a call button: within a
minute Realtime shows the page view, the source "prueba" and `click_to_call`.
The yellow "Data collection isn't active" banner on the stream clears within
48 hours of the first visit.

## Google Search Console

**Status, December 16, 2026:** the Domain property `safehouseins.com` already
existed and is verified (by DNS, which is why nothing in the repo shows it).
The sitemap `https://www.safehouseins.com/sitemap.xml` was submitted on
December 9, 2026, last read December 13, status Success, 690 pages. On the day
of publishing, submit it again so Google reads the 760 addresses sooner. The
steps below are for a new property, kept for reference.

1. Go to search.google.com/search-console with the same account.
2. **Is the site already there?** Open the property list, top left. If
   `safehouseins.com` appears as a *Domain* property and opens without asking
   for verification, skip to step 6.
3. Add property → **Domain** (left box) → `safehouseins.com` (no https, no
   www). A Domain property covers www, the bare domain and both languages.
4. Google shows a TXT record: `google-site-verification=…`. Copy it.
5. The domain's DNS is in Cloudflare: dash.cloudflare.com → safehouseins.com →
   DNS → Records → Add record. Type **TXT**, Name `@`, Content the value
   copied, TTL Auto → Save. Back in Search Console press Verify (it can take a
   few minutes). Leave the record in place for good.
6. Sitemaps → enter `https://www.safehouseins.com/sitemap.xml` → Submit.
   **Do this after the expansion is on Live**: before that the Live sitemap
   lists 690 addresses, after it 760.
7. Settings → Users and permissions: add anyone else who should see it.

Nothing in the repo changes for Search Console. The first data appears two or
three days after verification; it is the baseline to compare the expansion
against, so verifying *before* publishing is worth it.

None of this was done on the owner's behalf: creating accounts and properties
is the owner's to do.

## Safeguards

- **Only the real site reports.** Analytics loads only when the page is on
  `www.safehouseins.com` (or the bare domain). Staging previews, local servers
  and tests never send anything, so test traffic cannot pollute the numbers.
- **Global Privacy Control and Do Not Track are honoured**: Analytics is not
  loaded at all for those visitors. The request's origin still works — it
  never leaves the site.
- `allow_google_signals` and ad personalisation are off; GA4 does not store IP
  addresses.
- **The address Google receives is rebuilt from a list** (`clean()` in the
  script): it keeps `utm_*`, the ad click ids (`gclid`, `gbraid`, `wbraid`,
  `msclkid`) and the two product parameters (`type`, `line`), and drops every
  other parameter. No page puts personal data in its address today; this
  makes sure a future link cannot. An outside referrer is sent as its origin
  only, so a search typed into Google never reaches Analytics.
- The privacy policy's section 10 already says the site uses cookies and
  similar technologies to understand how visitors use it. If advertising
  features are ever turned on, that section needs a lawyer's look first.
- The script's address carries a short hash of its contents (`?v=…`), added
  by `i18n.tracking()`, so a change reaches visitors at once even though
  `/assets/` is cached for a year.

## The request's origin is separate from Analytics

`window.shOrigin()` gives each form the visit's first page, referrer host, UTM
tags and channel, plus the page the button was on; the server stores it with
the request (`origin_json`) and shows it to the agent. That works with
Analytics off, and it is what will appear in the AMS Callback Queue — see
`docs/ams-request-lines.md`.

## Links for an ad campaign

Every ad must carry its tags, or the visit reads as plain Google or Facebook
traffic. Lowercase, no spaces, never a person's name:

- Google Ads (account settings → Tracking → *Final URL suffix*; leave
  auto-tagging on): `utm_source=google&utm_medium=cpc&utm_campaign=<name>`
- Meta (ad → Tracking → *URL parameters*):
  `utm_source=facebook&utm_medium=paid_social&utm_campaign=<name>&utm_content=<ad>`

A `utm_medium` that starts with `cpc`, `ppc` or `paid`, or a Google, Microsoft
or TikTok click id (`gclid`, `gbraid`, `wbraid`, `msclkid`, `ttclid`), makes
the channel `paid`. A Facebook link with only `fbclid` reads as `social`,
because an ordinary post carries it too: that is why the tags matter. The
origin lasts for the browser tab: someone who sees the ad and returns another
day by typing the address reads as `direct`.

## Testing

```
NODE_PATH=/opt/node22/lib/node_modules node tools/trackbrowser.js
```

31 checks in a real browser, with the real ID, every request to Google answered
by the test itself so nothing reaches the property: the events, once each;
nothing personal in them or in the address sent; nothing requested from Google
on a non-production host; one tag and one page view per page on the real host;
nothing loading under Global Privacy Control.
