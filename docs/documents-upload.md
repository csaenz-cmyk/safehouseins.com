# Client documents — `/upload`

Where a client sends what an agent asked for: photos of the vehicle, the
registration, proof of insurance, any other paper. English at `/upload`,
Spanish at `/es/upload`. The page is `noindex` — it is a link an agent sends
(by text, email, or from a card), not a page to find in a search. It is not in
the menu or footer; adding it there is a design decision for the owner.

## What the client sees

- Name (required), policy number, phone and a note (optional).
- "Take a photo or choose files": as many as they need, photos and PDFs, up to
  10 MB each. On a phone it offers the camera.
- Large photos are made smaller in the browser before they go (longest side
  2400 px, JPEG ~85 %): still sharp for a registration, far faster on a weak
  signal. PDFs and HEIC (iPhone) go as they are.
- Each file shows its own progress; a file that fails is retried up to three
  times alone, and pressing Send again never resends one already sent.
- A confirmation with a number `DU-YYMMDD-XXXXXX`.
- Next to the form: "Prefer to text?" with the text line, 915-594-3777.

## How it is taken in (`server/documents.js`)

| Step | Request | Does |
| --- | --- | --- |
| start | `POST /api/documents/start` (JSON) | Turnstile, honeypot, rate limits (8 per connection per hour, 120 site-wide), saves the fields, returns the number and a 32-character token (stored only as a hash, good for 6 hours) |
| file | `POST /api/documents/file` (multipart, one file) | checks the token, the type **by the file's bytes** (JPEG, PNG, WebP, HEIC/HEIF, PDF), 10 MB, at most 60 files and 400 MB per submission; stores it |
| finish | `POST /api/documents/finish` (JSON) | marks it received and sends the notice (once) |

Every request must come from the site itself (`Origin`).

**Storage.** With an R2 bucket bound as `DOCS` the files go there; without one
they are kept in D1 in 900 KB pieces (like the careers resumes). Either way
nothing has a public address: files are served only by
`/api/admin/documents/<id>/files/<n>`, behind the panel's sign-in, as
attachments with `Content-Security-Policy: sandbox` and `nosniff`.

**The notice** goes to contact@safehouseins.com (or `DOCS_TO` if set)
from `DOCS_FROM` (else `MAIL_FROM`), through the same Resend setup as the quote
form. It holds the number, the name, how many files, the language and a link to
`/admin#doc/<id>`. Never the files, the policy number, the phone or the note.

## The AMS

When `AMS_DOCS_URL` (`https://agentlogin.safehouseins.com/web-docs`) and
`AMS_DOCS_SECRET` are set, each file is also sent to the AMS as it arrives
(after the client has their answer), and at the finish the AMS gets one task,
**📎 Documentos del sitio web — <name> (N)**, with what the client typed. The
AMS keeps the files in its private `client-docs` bucket under `web-intake/`,
and never files them under a client on its own: a typed name or policy number
does not prove whose file it is (the AMS's ownership rule). In the task,
**View website documents** shows them, suggests clients by policy number, phone
or name, and opens them in the chosen client's **Upload Document** form.

- 10 MB per file is the AMS bucket's limit, so it is the page's limit too.
- Test sends (`QUOTE_TEST_MODE`, `X-Quote-Test`) never go to the AMS.
- A file or task the AMS did not take shows "No llegó" in the panel, with
  **Reenviar al AMS**. Sending twice is harmless: one copy per file, one task
  per submission.
- The AMS side is `functions/web-docs.js` in the AMS repo, with
  `WEB_DOCS_SECRET` = the same value as `AMS_DOCS_SECRET` here.

## The panel — Documentos

List (Por revisar / Revisados / Todos, search by name, policy or number), and
each submission with thumbnails, Ver / Descargar per file, Descargar todos,
Marcar revisado, Reenviar aviso and Borrar envío. Downloads, marks, resends and
deletions are written to the Registro. Permissions: `docs.view`, `docs.manage`.

## To configure (owner)

1. **R2 bucket (recommended before Live).** D1's free size is limited and
   photos add up. Cloudflare → R2 → create a bucket (e.g. `safehouse-docs`,
   private, no public access) → Pages project → Settings → Bindings → R2 →
   variable name `DOCS`, for Production and Preview. Files sent before the
   binding stay in D1 and keep working.
2. The AMS: a long random secret, set as `AMS_DOCS_SECRET` (and
   `AMS_DOCS_URL`) in this site's Pages project and as `WEB_DOCS_SECRET` in the
   AMS project. On Staging, leave them unset unless a test should reach the
   real AMS.
3. Optional: `DOCS_TO` / `DOCS_FROM` to send the notices somewhere other than
   contact@safehouseins.com.
4. Turnstile and Resend are already set for the quote form; nothing new.

## Retention

Files are kept until someone deletes them in the panel. A submission that was
started but never got a file is removed after a day. How long to keep client
documents is a decision for the agency (and the carriers' requirements) — none
is applied automatically yet.

## Tests

`node --test server/test/documents.test.mjs`; locally `node tools/devserver.mjs`
serves the page and the API (files in memory).
