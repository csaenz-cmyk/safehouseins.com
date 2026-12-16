# Is Staging isolated from production? — what to check in Cloudflare

The repo cannot answer this: bindings and variables live in the Cloudflare
dashboard and are not readable from code. What the code guarantees is listed
first; the rest is a ten-minute look by the owner.

## What the code already guarantees

- Every `*.pages.dev` address is served with `X-Robots-Tag: noindex` by
  Cloudflare, and no canonical, hreflang or sitemap entry names a preview host.
- Analytics never loads off `www.safehouseins.com` (`assets/sh-track.js`).
- A request marked as a test (`X-Quote-Test` where `ALLOW_TEST_HEADER=1`) is
  stored with `is_test`, sends no mail and is never copied to the AMS.
- Nothing is copied to the AMS unless `AMS_DOCS_URL` and `AMS_DOCS_SECRET`
  are both set in that environment.
- A missing database or mail setting refuses the request; it never falls back
  to another environment's.

## What to look at

dash.cloudflare.com → Workers & Pages → **safehouse-site** → Settings. At the
top of the page, the **environment selector** switches between *Production*
and *Preview*. Look at each line in **Preview**, then compare with Production.

### Bindings (Settings → Bindings)

| Binding | Preview must be | Why |
|---|---|---|
| `DB` (D1) | `safehouse-quotes-staging` — **not** `safehouse-quotes` | Otherwise Staging requests, cards, reviews and applications are written into the production tables |
| `DOCS` (R2), if present | a staging bucket, or absent | With the production bucket, files uploaded on Staging land beside real clients' documents. Absent is fine: files then go to the staging D1 |

### Variables (Settings → Variables and Secrets)

| Name | Preview must be | If it is wrong |
|---|---|---|
| `MAIL_SUBJECT_PREFIX` | `[TEST] ` | Staging notices look like real requests in the inbox |
| `ALLOW_TEST_HEADER` | `1` in Preview, **absent in Production** | In Production it would let anyone store requests that send no notice |
| `QUOTE_TEST_MODE` | absent in Production | Same, for every request |
| `AMS_DOCS_URL`, `AMS_DOCS_SECRET`, `AMS_QUOTE_URL` | **absent** | Staging requests and uploads would appear in the real Callback Queue |
| `AMS_REQUEST_LINES` | absent | — |
| `PANEL_MODE` / `PANEL_PASSWORD` | `staging` + a password, Preview only | In Production the panel must be behind Cloudflare Access, never a password |
| `DEV_NO_AUTH` | absent everywhere | It turns the panel's login off |
| `AGENT_LINK_ONLY` | `1` | — |
| `TURNSTILE_SITEKEY` / `TURNSTILE_SECRET` | may be absent | Production needs both (customer confirmations require Turnstile there) |
| `HASH_SALT`, `ATTRIBUTION_SECRET` | a value different from Production's | Good practice: a secret that signs cookies should not be shared between environments |
| `MAIL_TO`, `DOCS_TO`, `FEEDBACK_TO`, `CAREERS_TO` | blank, or a test inbox | Blank sends to the real inboxes, marked `[TEST]` |
| `RESEND_API_KEY` | may be the same key | Staging mail counts against the same sending quota |

Still real on Staging, by design: a person who presses Send on a preview
causes a `[TEST]` email to the agency's inbox, and a confirmation to whatever
address they typed. Use `@example.com` addresses when trying a form by hand.

### Who can open a preview

Settings → General → **Preview access**. Today the previews answer without a
login (they are noindex, not private). To make them private, *Restrict
previews* puts them behind Cloudflare Access with the listed emails — then the
automated checks in this repo need the host allowed or a service token.

### The AMS project (`safehouse-ams`)

Same selector, same question for **its** Preview environment:
`SUPABASE_URL` / `SUPABASE_SERVICE_KEY` should not be the production project's
if a preview is ever used to try `web-request-lines` (see
`docs/ams-request-lines.md`, step 4).

## A proof that changes nothing in production

After the look, one request shows the wiring end to end. From a terminal:

```
curl -s -X POST https://staging-seo-expansion.safehouse-site.pages.dev/api/quote-request \
  -H 'Origin: https://staging-seo-expansion.safehouse-site.pages.dev' \
  -H 'Content-Type: application/json' -H 'X-Quote-Test: 1' \
  --data '{"idemKey":"isolation-check-0000000001","line":"gl","lang":"en","website":"",
    "contact":{"firstName":"PRUEBA","lastName":"AISLAMIENTO","phone":"9155550100","email":"prueba@example.com"},
    "form":{"firstName":"PRUEBA","lastName":"AISLAMIENTO","source":"request-form","preferredLanguage":"en",
      "request":{"businessName":"Prueba","zip":"79925","state":"TX"}},
    "consents":{"notice":{"text":"test","version":"2026-11-12"},"sms":{"accepted":false,"text":""},
      "marketing":{"accepted":false,"text":"test","version":"2026-11-12"}}}'
```

Expected: `{"ok":true,"id":"SH-…"}`; **no email arrives**; in D1 →
`safehouse-quotes-staging` → Console, `SELECT id, is_test, delivery FROM
quote_requests ORDER BY created_at DESC LIMIT 1` shows that id with
`is_test = 1`, `delivery = 'test'`; the same query on `safehouse-quotes`
(production) does **not** show it; nothing new in the AMS Callback Queue.
If an email does arrive, `ALLOW_TEST_HEADER` is not set in Preview — it will be
marked `[TEST]` if the prefix is, and that is the thing to fix.

This was deliberately not run from the build machine: without knowing the
variables, it could have sent mail.

## Checked on December 16, 2026

The owner's screenshots of both environments:

- Preview: `DB` = `safehouse-quotes-staging`, no `DOCS`, `ALLOW_TEST_HEADER=1`,
  `MAIL_SUBJECT_PREFIX=[TEST]` (possibly without the trailing space, which only
  joins it to the subject), `PANEL_MODE=staging` with `PANEL_PASSWORD`, no `AMS_*`,
  no `DEV_NO_AUTH`. `CUSTOMER_CONFIRMATION=1`, so use `@example.com` by hand.
- Production: `DB` = `safehouse-quotes`, `DOCS` = `safehouse-docs`, Access
  (`ACCESS_TEAM_DOMAIN`, `ADMIN_ACCESS_AUD`), both Turnstile keys, `AMS_DOCS_URL`
  and `AMS_DOCS_SECRET`; no `ALLOW_TEST_HEADER`, `QUOTE_TEST_MODE`,
  `PANEL_PASSWORD` or `DEV_NO_AUTH`.
- `AMS_DOCS_SECRET` in Production was stored as *Text*, readable in the
  dashboard; the owner changed it to *Secret* the same day. It takes effect
  with the next Production deployment. The owner then **rotated it** on
  December 16, in Cloudflare Production and in the AMS. Pages reads variables
  at deployment, so Live keeps sending the old value — AMS copies fail
  (`ams_status = failed`, nothing lost) until Production is redeployed
  (Deployments → latest Production → Retry deployment) and the failed rows are
  sent again from the panel (Reenviar al AMS). Original note: its value was shown in a
  screenshot, so rotate it — in Cloudflare Production **and** in the AMS at the
  same moment, with the owner's authorization, or uploads and quote copies stop
  reaching the AMS.
- The proof above was run: `SH-261216-HP983N` (`idemKey`
  `isolation-check-20261216a`) answered `{"ok":true}`. Confirmed by the owner:
  no email; in `safehouse-quotes-staging` with `is_test = 1`, `delivery = test`;
  absent from `safehouse-quotes`; nothing in the AMS Callback Queue.
  **Staging is isolated from production.**
- Preview access: **public** (Cloudflare's default), in both environments' view.
  Kept that way on purpose for now — the previews are noindex, the panel asks
  for its password, and the data goes to the staging database; restricting
  them would also stop `tools/previewshots.js` and the other browser checks
  unless they are given a service token.
