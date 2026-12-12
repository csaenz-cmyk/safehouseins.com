# Customer feedback — `/review`

The link the agency sends customers after serving them:
**https://www.safehouseins.com/review** (Spanish: `/es/review`). Add
`?a=<agent card slug>` to know whose customer it was —
`/review?a=maria-lopez` — and the panel shows that agent on the answer.

## What the customer sees

Two choices.

- **Good** → a dialog with five stars (required), an optional comment and an
  optional name. Thank-you screen.
- **Bad** → what happened (required), how many stars (required), optional name
  and phone, and "I want a call about this" (needs the phone). Thank-you
  screen that says a call will come if they asked for one.
- **Both thank-you screens offer "Review us on Google"** (`GOOGLE_REVIEW` in
  `tools/genreview.py`, the link from the Google Business Profile's "Ask for
  reviews"). After Good it is a big button; after Bad a smaller one under the
  message that the team will read it. Clicking it copies the customer's
  comment so they can paste it on Google.

The page is `noindex` and not in the sitemap or the menu: it is for people who
got the link.

## Private answers, Google for everyone

Nothing typed on the page is posted anywhere. The owner first chose "private
only" and then (December 2026) a Google button **for every customer**, after
these were explained:

- **Sending only happy customers to Google ("review gating") is forbidden** by
  Google's review policy, and the FTC treats suppressing negative reviews as
  deceptive. A page that asks "good or bad?" and then offers Google only to the
  "good" ones — or only at five stars — is exactly that. So the link is on
  *both* thank-you screens. Its size may follow the answer; its presence may
  not.
- **No site lets anyone publish a review on a customer's behalf.** A review
  posted by the business is a fake review, whatever the customer said.
- **Yelp forbids asking for reviews at all.** No Yelp link.

## Where answers go

- D1, table `feedback` (`server/feedback.js` creates it).
- A notice to `contact@safehouseins.com` for every **bad** answer: number,
  stars, name, whether they want a call and a link to the panel. Never the
  comment or the phone.
- The panel, tab **Reseñas** (`/admin#reviews`): KPIs for 90 days, filters,
  each answer, and "Marcar atendida" with a note of what was done. The red
  count on the tab is bad answers not yet handled.

## Settings (Cloudflare Pages → Settings → Variables)

| Name | What it does |
| --- | --- |
| `FEEDBACK_TO` | Who gets the notice. Default `contact@safehouseins.com`. |
| `FEEDBACK_NOTIFY` | `all` sends a notice for good answers too. Default: bad only. |

Mail, Turnstile and test mode are the quote form's (`docs/quote-requests.md`):
`RESEND_API_KEY`, `MAIL_FROM`, `TURNSTILE_*`, `ALLOW_TEST_HEADER`,
`QUOTE_TEST_MODE`.

## Files

| File | |
| --- | --- |
| `tools/genreview.py` | Writes `review.html` and `es/review.html`. In the rebuild loop. |
| `locales/*/review.json` | Every word on the page. |
| `functions/api/feedback.js` → `server/feedback.js` | Takes the answer. |
| `server/admin.js` (`feedbackApi`), `server/admin-ui.js` | The Reseñas tab. |
| `server/test/feedback.test.mjs` | `node --test server/test/*.test.mjs` |
