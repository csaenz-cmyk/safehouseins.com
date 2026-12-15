# Measuring conversions

December 2026. **The site had no analytics of any kind before this**: no
Google Analytics tag, no Tag Manager, no Search Console verification file or
meta tag in the repo. What is built now is ready and switched off; it starts
measuring when one line is filled in.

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

## Switching it on — what is needed from the owner

1. **A GA4 property** for `www.safehouseins.com` in the agency's Google
   account, and its **measurement ID** (`G-XXXXXXXXXX`). Free.
2. Put it in `tools/nap.py` → `GA4_ID = 'G-…'`, rebuild, publish.
3. In GA4 → Admin → Custom definitions, register these event-scoped
   dimensions (same names): `form`, `product`, `link_area`, `page_lang`,
   `page_state`, `page_city`, `origin_page`, `origin_state`, `origin_city`,
   `visit_channel`. Without this GA4 collects them but does not show them.
4. Mark `quote_submit`, `click_to_call`, `click_to_text` as key events.
5. **Search Console:** add the property `safehouseins.com` as a *Domain*
   property, verified with a DNS TXT record at the registrar — that covers www,
   non-www and both languages and needs nothing in the repo. Submit
   `https://www.safehouseins.com/sitemap.xml`.

None of this was done on the owner's behalf: creating accounts and properties
is the owner's to do.

## Safeguards

- **Only the real site reports.** Analytics loads only when the page is on
  `www.safehouseins.com` (or the bare domain). Staging previews, local servers
  and tests never send anything, so test traffic cannot pollute the numbers.
- **Global Privacy Control and Do Not Track are honoured**: Analytics is not
  loaded at all for those visitors. The request's origin still works — it
  never leaves the site.
- `allow_google_signals` and ad personalisation are off; IPs are anonymised by
  GA4 itself.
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

## Testing

```
NODE_PATH=/opt/node22/lib/node_modules node tools/trackbrowser.js
```

21 checks in a real browser: the events, once each; nothing personal in them;
nothing requested from Google on a non-production host; Analytics loading on
the real host with an ID; nothing loading under Global Privacy Control.
