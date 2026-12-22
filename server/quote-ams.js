import { bizLayout } from './biz-layout.js';
import { inMexico, phoneText } from './phone.js';
import { QUOTE_LINES, AMS_GATED_LINES } from './lines.js';
// A quote request, on to the AMS — after it is saved and the agency is told.
//
// The AMS (functions/web-quote.js there) turns it into a Callback Queue entry,
// CB-WEB-<request number>. For a car request it carries the drivers and
// vehicles already mapped, so an agent presses "⚡ Start Quote" and the quote
// opens filled in. The AMS never files it under a client by itself: what a
// visitor types does not prove who they are, and the client is created when an
// agent starts the quote.
//
// Same shared secret and host as client documents (server/documents.js):
// AMS_DOCS_SECRET, and AMS_QUOTE_URL or, when that is unset, the AMS_DOCS_URL
// address with /web-docs replaced by /web-quote. Nothing new to configure.
// Never for a test request, and never on a version without those variables —
// leave them unset on Staging so a trial request does not reach real agents.
//
// Best effort: the request is already received and the notice sent. A failure
// is recorded (ams_status 'failed' with the HTTP status) and the panel can send
// it again; the AMS side is idempotent, so a repeat cannot make a second entry.

const LATER = [
  "ALTER TABLE quote_requests ADD COLUMN ams_status TEXT NOT NULL DEFAULT 'off'",
  'ALTER TABLE quote_requests ADD COLUMN ams_at TEXT',
  'ALTER TABLE quote_requests ADD COLUMN ams_error TEXT',
];
const added = new WeakMap();
export function ensureAmsColumns(db) {
  if (!added.has(db)) {
    added.set(db, (async () => {
      for (const s of LATER) {
        try { await db.prepare(s).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) { added.delete(db); throw e; } }
      }
    })());
  }
  return added.get(db);
}

export function amsQuoteUrl(env) {
  if (env.AMS_QUOTE_URL) return env.AMS_QUOTE_URL;
  if (env.AMS_DOCS_URL && /\/web-docs\/?$/.test(env.AMS_DOCS_URL)) return env.AMS_DOCS_URL.replace(/\/web-docs\/?$/, '/web-quote');
  return '';
}
// The five lines the AMS has always known — and the request form's eight once
// AMS_REQUEST_LINES=1 says the AMS has been taught them (docs/ams-request-lines.md).
// Without the switch the AMS would answer 400 "line" to each one.
export const amsQuoteOn = (env, rec) => !!(amsQuoteUrl(env) && env.AMS_DOCS_SECRET && rec && !rec.is_test
  && (QUOTE_LINES.includes(rec.line) || (env.AMS_REQUEST_LINES === '1' && AMS_GATED_LINES.includes(rec.line))));

// What the AMS reads. The form is sent exactly as the visitor's browser built
// it — it is already the AMS contract (docs/quote-api.md); nothing is renamed
// here, because mapping in two places is how they drift.
export function amsQuoteBody(rec) {
  let form = {};
  try { form = JSON.parse(rec.form_json || '{}'); } catch (e) { form = {}; }
  let origin = null;
  try { origin = rec.origin_json ? JSON.parse(rec.origin_json) : null; } catch (e) { origin = null; }
  const layout = bizLayout(form);
  // The AMS keeps ten digits and puts +1 before them, so a number in Mexico
  // would come out as somebody else's in the United States. It goes in words.
  const mx = inMexico(rec.phone);
  if (mx) form = { ...form, phone: '', notes: 'Phone in Mexico: ' + phoneText(rec.phone) + (form.notes ? '\n' + form.notes : '') };
  return {
    id: rec.id, line: rec.line, lang: rec.lang, createdAt: rec.created_at,
    // Where it came from (page, first page, referrer host, campaign tags). The
    // AMS ignores a field it does not know, so this is safe before it reads it.
    ...(origin ? { origin } : {}),
    // A business or commercial-vehicle request, already in order with its
    // questions' words (server/biz-layout.js): the AMS shows it as it comes.
    ...(layout ? { layout } : {}),
    contact: { firstName: rec.first_name, lastName: rec.last_name, email: rec.email, phone: mx ? '' : rec.phone },
    form,
    consents: {
      notice: { text: rec.notice_text, version: rec.notice_version, at: rec.notice_at },
      sms: { accepted: !!rec.sms_consent, text: rec.sms_text || '', at: rec.sms_at || null },
      marketing: { accepted: !!rec.marketing_consent, version: rec.marketing_version, at: rec.marketing_at || null },
    },
  };
}

export async function syncQuoteAms(env, db, rec, fetchImpl = fetch) {
  if (!amsQuoteOn(env, rec)) return 'off';
  await ensureAmsColumns(db);
  let status = 'failed', error = null;
  try {
    const r = await fetchImpl(amsQuoteUrl(env), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-site-secret': env.AMS_DOCS_SECRET },
      body: JSON.stringify(amsQuoteBody(rec)),
    });
    if (r.ok) status = 'sent';
    else error = 'HTTP ' + r.status;
  } catch (e) {
    error = String((e && e.message) || 'network').slice(0, 200);
  }
  await db.prepare('UPDATE quote_requests SET ams_status = ?, ams_at = ?, ams_error = ? WHERE id = ?')
    .bind(status, new Date().toISOString(), error, rec.id).run();
  // The request number and the outcome only, never what the person typed.
  console.log('[quote-ams]', rec.id, status, error || '');
  return status;
}
