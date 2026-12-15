# The eight request lines — from the form to the agency, and into the AMS

December 2026. Status: **the site side is built and on Staging; the AMS side is
a proposal that has not been applied, pushed or deployed.** Nothing here
changes the production AMS until the owner says so.

The eight lines: general liability (`gl`), business owners policy (`bop`),
workers' compensation (`wc`), professional liability (`pl`), commercial
property (`property`), trucking (`trucking`), Mexico tourist auto (`mexico`),
mobile homes (`mobilehome`). The list is `REQUEST_LINES` in `server/lines.js`.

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

### Order of operations (none done yet)

1. **AMS:** apply the patch on a branch (`git am docs/ams-request-lines.patch`
   from the AMS repo), run `node tests/test_web_quote.mjs`, follow the AMS's
   own release steps, deploy.
2. **Check from the AMS side** with one fictitious request posted to its
   `/web-quote` (the test file shows the body), then delete that row.
3. **Site:** set `AMS_REQUEST_LINES=1` in the Pages project (Production; and
   Preview only if previews should also write to the AMS — today they should
   not). Until that variable is `1` the site does not send these lines, so the
   site can go Live before or after the AMS change in either order.
4. **Roll back:** remove `AMS_REQUEST_LINES`. Requests keep arriving by email
   and on the agent page exactly as now. Nothing is lost either way: the AMS
   copy runs *after* the request is saved and the notice sent, and a failed
   copy never changes what the customer sees.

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
```

All run against `tools/devserver.mjs` — a local server with an in-memory
database and a mail stub. No request, email or record leaves the machine.
