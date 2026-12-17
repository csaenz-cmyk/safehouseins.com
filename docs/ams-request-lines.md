# The eight request lines — from the form to the agency, and into the AMS

December 2026. Status: **the site side is built and on Staging; the AMS side is
a proposal that has not been applied, pushed or deployed.** Nothing here
changes the production AMS until the owner says so.

The eight lines: general liability (`gl`), business owners policy (`bop`),
workers' compensation (`wc`), professional liability (`pl`), commercial
property (`property`), trucking (`trucking`), Mexico tourist auto (`mexico`),
mobile homes (`mobilehome`). The list is `REQUEST_LINES` in `server/lines.js`.

> **Update, 17 December 2026.** Six of the eight — `gl`, `bop`, `wc`, `pl`,
> `property` and `trucking` — are no longer asked on `/request`: they are
> coverages of the business questionnaire on `/quote`, which sends line
> `business` (or `commercial` for vehicles alone). `/request` keeps `mexico` and
> `mobilehome`; the server still accepts the old six from a cached page. The
> same switch, `AMS_REQUEST_LINES=1`, now also holds back `business`, and the
> AMS branch carries a second commit (`1d6f7be`) that teaches it that line.
> `node tools/amsbridge.mjs <ams checkout>` checks both. See
> `docs/business-quote.md`.

## 1. How a request travels today

```
landing page ── "Request a quote" ──► /request?line=gl   (or /es/request?line=gl)
                                        │  the line's questions + contact + consent
                                        ▼
browser ── POST /api/quote-request ──► server/quote-request.js
              1. same-site only, 64 KB cap
              2. honeypot field ("website") — a bot that fills it gets a fake OK and nothing is saved
              3. Turnstile, where the environment has it configured
              4. every answer checked again on the server (line known, name, phone, email, ZIP, state TX/NM,
                 answers a flat list of at most 30 plain values)
              5. one request per press (idempotency key) — a second press returns the same number
              6. 5 an hour per connection, 60 an hour for the whole site
              7. saved in D1 (quote_requests), with the consent wording exactly as it was shown
              8. notice to contact@safehouseins.com: number, name, line, language — never the answers
              9. confirmation to the customer (CUSTOMER_CONFIRMATION=1), without their answers
        ◄── { ok, id } only when 7 and 8 both happened
              10. after the answer: copy to the AMS — today skipped for these eight lines
```

If the save or the notice fails, the visitor stays on the form with their
answers and the phone number, and pressing again sends the same request (same
number, one email). No "received" screen is ever shown for a request the
agency did not get.

**Where the agency sees it.** The notice email links to
`/agent/requests/<id>`: contact, product, every answer ("Request details"),
language, time received, the consents with their wording, and — new —
"Where it came from". While `AGENT_LINK_ONLY=1` the link carries a
per-request key; with Cloudflare Access set up it asks for a login instead.

## 2. What is recorded for each request

| You asked for | Where it is | Notes |
|---|---|---|
| Client and contact | `first_name`, `last_name`, `phone`, `email`; ZIP and state in the answers | |
| Product requested | `line` | one of the eight codes above |
| Information provided | `form_json` → `request` | the line's answers, option values in English in both languages |
| Client's language | `lang` (`en` / `es`) | the language of the page they used |
| Date of request | `created_at` (UTC; shown in El Paso time) | |
| Source page | `origin_json.page` | the page whose button opened the form |
| Traffic source and UTM | `origin_json`: `landing`, `referrer` (host only), `channel`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `click_id` (which ad platform, never the value) | new in stage 3; empty when the browser blocks storage |
| Follow-up status | **not on the site** | the site stores requests; it has no workflow. The AMS Callback Queue has one (`pending` → worked), which is why the integration below matters |

`origin_json` is new. The column is added by the Function on first use
(`ALTER TABLE … ADD COLUMN`, safe to repeat), so there is no manual migration.
The server keeps only the ten keys above, strips query strings from paths and
reduces a referrer to its host (`server/quote-request.js::originOf`,
tested in `server/test/origin.test.mjs`). The same origin is recorded for the
original quote form's five lines.

`channel` is the site's own first-touch reading of the visit: `paid` (an ad
click id), `campaign` (UTM tags), `ai` (ChatGPT, Perplexity, Gemini, Copilot,
Claude), `organic` (a search engine), `social`, `referral`, `direct`.

## 3. The integration with the Callback Queue

The AMS already receives the quote form's five lines at
`functions/web-quote.js` (`POST /web-quote`, guarded by the shared secret
`WEB_DOCS_SECRET` sent as `x-site-secret`). It writes a Callback Queue row
`CB-WEB-<request number>` with `status: 'pending'`, `source: 'website'`.

**What is missing there**, and what the proposal adds
(`docs/ams-request-lines.patch`, 1 commit on top of AMS `main` 4179d29):

1. The eight line codes and their labels, so the row says "General liability"
   rather than refusing an unknown line.
2. A `Language` detail on every web request.
3. The origin, as readable details: *Source page*, *First page of the visit*,
   *Came from*, *Channel*, *UTM source / medium / campaign / term / content*,
   *Ad click*.
4. Tests for all of it (`tests/test_web_quote.mjs`: 72 pass).

The answers need no change: `plainDetails()` already flattens `form.request`
into the row's details. **⚡ Start Quote** stays car-only — these lines have no
rater, the agent works them from the row.

Once applied, each of the eight appears in the Callback Queue with: client and
contact, product, the answers, language, date, source page, traffic source and
UTM, and the queue's own status for follow-up — the eight items asked for.

### Implementing it — step by step (none done yet)

Nothing below touches the production AMS until step 5, and step 5 needs the
owner's yes.

**1. Apply the patch on a branch of the AMS repo, not on `main`.**

```
cd safehouse-ams
git fetch origin && git checkout -b web-request-lines origin/main
git am /path/to/safehouseins.com/docs/ams-request-lines.patch
```

It changes two files: `functions/web-quote.js` and `tests/test_web_quote.mjs`.
If `git am` refuses because `main` moved, stop and re-make the patch rather
than forcing it.

**2. The AMS's own tests** — no network, no database:

```
node tests/test_web_quote.mjs          # expect: 72 ok, 0 fallas
```

**3. The two sides together, isolated** — the site's real submit calling the
AMS's real handler in one process, with a table in memory standing in for
Supabase and no mail:

```
cd safehouseins.com
node tools/amsbridge.mjs /path/to/safehouse-ams      # expect: all passed (30 checks)
```

What it proves, with fictitious people only:

- switch off (today): the quote form's five lines reach the queue, the eight
  are not sent, all thirteen are still saved and announced on the site;
- switch on: thirteen rows, one per request; a second press of Send and a
  retry of the same request number add no row and do not overwrite the first;
- each of the eight rows carries client, contact, product, answers, language,
  date, source page, UTM and `status: 'pending'`, and no rater seed;
- the car row is identical with the switch on and off — the original quote
  form is not affected;
- without the shared secret the AMS refuses.

Run against the AMS **without** the patch, the same script fails on the eight
lines (the AMS answers 400 `line`) and passes the quote-form part — which is
why the switch must not be turned on first.

**4. See it in the AMS screen, still isolated.** The Callback Queue is drawn
from the `callbacks` table, so the only way to *look* at a row without
production data is an AMS that points at a database that is not production:
a Cloudflare Pages **preview** deployment of the `web-request-lines` branch
whose Preview variables hold a test Supabase project (`SUPABASE_URL`,
`SUPABASE_SERVICE_KEY`) and its own `WEB_DOCS_SECRET`. If the AMS project's
Preview environment shares the production Supabase — check before pushing the
branch — skip this step rather than write test rows into the real queue; step 3
already covers the behaviour, and step 6 covers the look with one controlled row.

**5. Release the AMS** (owner's authorization): merge the branch and follow
the AMS's own deploy command in its `CLAUDE.md` (`npm run stamp` before the
commit, then deploy and push). The change is inert until the site sends the
new lines: the five existing lines behave as before.

**6. One controlled request in production, then the switch.**

1. In the site's Pages project, **Production**: set `AMS_REQUEST_LINES` = `1`
   and redeploy (a variable applies to the next deployment).
2. Send one request from `/request` with an obviously fictitious name
   ("PRUEBA — borrar").
3. In the AMS: one row `CB-WEB-SH-…` in the Callback Queue, reason
   "quote · general liability" (or the line chosen), with Language, Source
   page and the answers in its details. Press nothing that creates a client.
4. Send the same form again from a fresh page: a new request number, a second
   row — expected. Reload the first confirmation: no new row.
5. Send one car quote from `/quote`: its row still shows **⚡ Start Quote**.
6. Close the test rows in the queue.

On the site, `quote_requests.ams_status` says `sent` or `failed` per request,
with the HTTP status in `ams_error` — a failed copy is visible, and never
changes what the customer saw.

**7. Roll back:** remove `AMS_REQUEST_LINES` and redeploy the site. Requests
keep arriving by email and on the agent page exactly as now. The AMS change
can stay; without the switch nothing uses it.

### What the proposal does not do

- It does not create a client, a policy or a quote in the AMS. It adds a
  callback row for a person to work.
- It does not store follow-up status on the site. If the owner wants the
  panel to show status too, that is a second, small change — better decided
  after seeing the queue in use, to avoid keeping one status in two places.
- It does not send anything to the AMS from Staging unless Preview is given
  `AMS_DOCS_URL`/`AMS_DOCS_SECRET` — check those are blank in Preview.

## 4. Tests

```
node --test server/test/*.test.mjs                                   # 89: validation, storage, notice, origin, AMS switch
NODE_PATH=/opt/node22/lib/node_modules node tools/requestbrowser.js  # the eight lines in a browser, both languages
NODE_PATH=/opt/node22/lib/node_modules node tools/trackbrowser.js    # origin saved with the request; events
node tools/amsbridge.mjs /path/to/safehouse-ams                      # site + AMS together, in memory
```

All run against `tools/devserver.mjs` — a local server with an in-memory
database and a mail stub. No request, email or record leaves the machine.
