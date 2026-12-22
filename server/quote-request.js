// Quote requests: what happens when a visitor presses "Submit my request".
//
// The browser POSTs to /api/quote-request (functions/api/quote-request.js).
// This file checks it, keeps it, and tells the agency, in that order, and the
// visitor is only told "received" once both have happened:
//
//   1. same-site only, size-capped, a hidden honeypot field for bots
//   2. Cloudflare Turnstile, when TURNSTILE_SECRET is set (it must be, on Live)
//   3. the answers checked again here — the browser is never trusted
//   4. one request per idempotency key: a double press or a retry after a
//      network error returns the first request's number, never a second email
//   5. a per-connection limit (5 an hour) and a site-wide one (60 an hour)
//   6. saved in D1 (binding DB) with the exact consent wording shown
//   7. a short notice to contact@safehouseins.com: request number, name and a
//      link to read the rest behind Cloudflare Access (server/agent.js). No
//      licence number, date of birth, VIN or address ever goes by email.
//   7b. which agent's digital card brought the visitor, if any
//      (server/attribution.js). Best effort: an attribution that cannot be
//      worked out is recorded as unknown, and the request goes on regardless.
//   8. when CUSTOMER_CONFIRMATION=1, a confirmation to the customer in their
//      language (server/customer-email.js). Best effort: the request is
//      received once the agency knows, so a bounce here never hides that.
//
//   9. with AMS_DOCS_SECRET and the AMS address set (server/quote-ams.js), a
//      copy to the AMS, where it waits in the Callback Queue with the quote
//      form filled in. Best effort, after the answer: the visitor's request is
//      already received, and a failure is recorded for the panel to resend.
//
// Nothing here is a rater: no price is shown, and the AMS does not rate it on
// arrival either — an agent starts the quote.
//
// Logs carry the request number and status only, never what the person typed.

import { customerEmail } from './customer-email.js';
import { attribute, describe } from './attribution.js';
import { amsQuoteOn, syncQuoteAms } from './quote-ams.js';
import { LINES, REQUEST_LINES, LINE_EN } from './lines.js';
import { BIZ } from './biz-schema.js';

export { LINES };

const MAX_BODY = 64 * 1024;
const PER_IP_HOUR = 5;
const SITE_HOUR = 60;

export class Refusal extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
const refuse = (status, code) => { throw new Refusal(status, code); };

// ------------------------------------------------------------------ store ---
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS quote_requests (
     id TEXT PRIMARY KEY,
     idem_key TEXT NOT NULL UNIQUE,
     created_at TEXT NOT NULL,
     line TEXT NOT NULL,
     lang TEXT NOT NULL,
     first_name TEXT NOT NULL,
     last_name TEXT NOT NULL,
     email TEXT NOT NULL,
     phone TEXT NOT NULL,
     form_json TEXT NOT NULL,
     notice_text TEXT NOT NULL,
     notice_version TEXT NOT NULL,
     notice_at TEXT NOT NULL,
     sms_consent INTEGER NOT NULL,
     sms_text TEXT,
     sms_at TEXT,
     marketing_consent INTEGER NOT NULL,
     marketing_text TEXT NOT NULL,
     marketing_version TEXT NOT NULL,
     marketing_at TEXT,
     ip_hash TEXT NOT NULL,
     delivery TEXT NOT NULL DEFAULT 'pending',
     delivered_at TEXT,
     attempts INTEGER NOT NULL DEFAULT 0,
     customer_delivery TEXT NOT NULL DEFAULT 'off',
     customer_delivered_at TEXT,
     is_test INTEGER NOT NULL DEFAULT 0,
     view_key TEXT NOT NULL DEFAULT ''
   )`,
  'CREATE INDEX IF NOT EXISTS quote_requests_ip ON quote_requests (ip_hash, created_at)',
  'CREATE INDEX IF NOT EXISTS quote_requests_created ON quote_requests (created_at)',
];
// Once per database per running instance; the statements are no-ops after the
// first time, so a fresh deployment needs no setup step.
const ready = new WeakMap();
// Columns added after the table first shipped. D1 has no ADD COLUMN IF NOT
// EXISTS, so each is tried and "duplicate column" is the answer that means done.
const LATER = ['ALTER TABLE quote_requests ADD COLUMN origin_json TEXT'];
export function ensureSchema(db) {
  if (!ready.has(db)) {
    ready.set(db, (async () => {
      await db.batch(SCHEMA.map((s) => db.prepare(s)));
      for (const s of LATER) {
        try { await db.prepare(s).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; }
      }
    })().catch((e) => { ready.delete(db); throw e; }));
  }
  return ready.get(db);
}

// ----------------------------------------------------------------- checks ---
const str = (v, max) => (typeof v === 'string' ? v.trim() : '').slice(0, max);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
const IDEM = /^[A-Za-z0-9-]{16,64}$/;

export function phoneDigits(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  return d;
}

function consent(c, required) {
  if (!c || typeof c !== 'object') refuse(400, 'consent');
  const text = str(c.text, 4000), version = str(c.version, 40);
  if (required && (!text || !version)) refuse(400, 'consent');
  return { accepted: c.accepted === true, text, version };
}

// What the server needs to trust; the form's own rules (quote.html valid())
// are stricter and stay there. This is the floor a hand-made request must
// clear, not a second copy of every question.
export function check(body) {
  if (!body || typeof body !== 'object') refuse(400, 'body');
  const idemKey = str(body.idemKey, 64);
  if (!IDEM.test(idemKey)) refuse(400, 'idem');
  const line = body.line;
  if (!LINES.includes(line)) refuse(400, 'line');
  const lang = body.lang === 'es' ? 'es' : 'en';

  const c = body.contact || {};
  const firstName = str(c.firstName, 60), lastName = str(c.lastName, 60);
  const email = str(c.email, 254), phone = phoneDigits(c.phone);
  if (!firstName || !lastName) refuse(400, 'name');
  if (phone.length !== 10) refuse(400, 'phone');
  if (!EMAIL.test(email)) refuse(400, 'email');

  const form = body.form;
  if (!form || typeof form !== 'object' || Array.isArray(form)) refuse(400, 'form');
  const formJson = JSON.stringify(form);
  if (formJson.length > 48 * 1024) refuse(413, 'form');
  const list = (k) => (Array.isArray(form[k]) ? form[k] : []);
  if (list('drivers').length > 10 || list('vehicles').length > 10) refuse(400, 'form');
  if (line === 'car' && (!list('vehicles').length || !list('drivers').length)) refuse(400, 'form');
  if (line === 'home' && (!form.property || typeof form.property !== 'object')) refuse(400, 'form');
  if (line === 'moto' && (!form.motorcycle || typeof form.motorcycle !== 'object')) refuse(400, 'form');
  // The short request form (/request/): its answers travel in form.request,
  // every one a plain value, so nothing nested reaches the agent's page.
  if (REQUEST_LINES.includes(line)) {
    const r = form.request;
    if (!r || typeof r !== 'object' || Array.isArray(r)) refuse(400, 'form');
    const vals = Object.values(r);
    if (vals.length > 30 || vals.some((x) => x !== null && typeof x === 'object')) refuse(400, 'form');
  }

  // The business questionnaire (business, and commercial vehicles from /quote):
  // the coverages asked for are known codes, and every answer is a plain
  // value, a section of plain values, or a list of items of plain values —
  // the shape the agent page and the AMS lay out, and nothing deeper.
  if (line === 'business' || form.bizVersion) {
    const codes = form.coverageCodes;
    if (!Array.isArray(codes) || !codes.length || codes.length > BIZ.coverages.length + 1
      || codes.some((c) => typeof c !== 'string' || !BIZ.coverages.concat(BIZ.extra || []).includes(c))) refuse(400, 'form');
    const flat = (o) => o && typeof o === 'object' && !Array.isArray(o)
      && Object.values(o).every((x) => x === null || typeof x !== 'object');
    for (const [key, v] of Object.entries(form)) {
      if (key === 'coverageCodes' || key === 'coveragesRequested') {
        if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) refuse(400, 'form');
      } else if (Array.isArray(v)) {
        if (v.length > 30 || !v.every(flat)) refuse(400, 'form');
      } else if (v !== null && typeof v === 'object' && !flat(v)) refuse(400, 'form');
    }
  }

  const k = body.consents || {};
  const notice = consent(k.notice, true);
  const sms = consent(k.sms, false);
  const marketing = consent(k.marketing, true);
  if (sms.accepted && !sms.text) refuse(400, 'consent');

  return { idemKey, line, lang, firstName, lastName, email, phone, form, formJson, notice, sms, marketing,
    origin: originOf(body.origin) };
}

// Where the request came from, as the browser remembers it (assets/sh-track.js):
// the page the form was opened from, the first page of the visit, the site that
// sent the visitor and the campaign tags on that first address. It is optional
// and never trusted for anything but reading: a fixed set of short, plain
// fields, paths without their query string, a host instead of a full address.
// Nothing here identifies a person.
const ORIGIN_KEYS = ['page', 'landing', 'referrer', 'channel', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'click_id'];
const PLAIN = /[\u0000-\u001f\u007f<>`\\]/g;
export function originOf(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const out = {};
  for (const k of ORIGIN_KEYS) {
    let v = typeof o[k] === 'string' ? o[k].replace(PLAIN, '').trim() : '';
    if (!v) continue;
    if (k === 'page' || k === 'landing') { v = v.split(/[?#]/)[0]; if (v[0] !== '/') continue; }
    if (k === 'referrer') { v = v.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0].toLowerCase(); if (!/^[a-z0-9.-]{3,}$/.test(v)) continue; }
    if (k === 'click_id' && !/^(gclid|gbraid|wbraid|msclkid|ttclid|fbclid)$/.test(v)) continue;
    out[k] = v.slice(0, 120);
  }
  return Object.keys(out).length ? out : null;
}

// ------------------------------------------------------------- utilities ---
export async function sha256(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// SH-261112-7KQ4MZ: the date it came in, then six characters nobody can guess
// or mistake for one another (no 0/O, 1/I/L).
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
// The key in the notice's link while the agent page has no login
// (AGENT_LINK_ONLY=1): 32 characters, about 158 bits — not something anyone
// finds by trying.
export function newKey() {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((b) => ALPHA[b % ALPHA.length]).join('');
}

export function newId(now = new Date()) {
  const r = crypto.getRandomValues(new Uint8Array(6));
  const d = now.toISOString().slice(2, 10).replace(/-/g, '');
  return 'SH-' + d + '-' + [...r].map((b) => ALPHA[b % ALPHA.length]).join('');
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function elPaso(iso) {
  return new Date(iso).toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'long', timeStyle: 'short' });
}



// ------------------------------------------------------------- turnstile ---
export async function turnstile(env, token, ip, fetchImpl) {
  if (!env.TURNSTILE_SECRET) return;           // see docs/quote-requests.md
  if (!token || typeof token !== 'string' || token.length > 4096) refuse(403, 'bot');
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  let d = {};
  try {
    const r = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    d = await r.json();
  } catch (e) { refuse(503, 'bot-check'); }
  if (!d.success) refuse(403, 'bot');
}

// ---------------------------------------------------------------- delivery ---
// A business request names the coverages asked for — their names only, never
// an answer about the business.
function coverageRow(rec) {
  let f = null;
  try { f = JSON.parse(rec.form_json || 'null'); } catch { return []; }
  const c = f && Array.isArray(f.coverageCodes) ? f.coverageCodes : null;
  if (!c || !c.length) return [];
  return [['Coverages', c.map((x) => BIZ.covEn[x] || x).join(', ')]];
}

// The notice the agency reads. Deliberately thin: who, which line, which
// language, and where to read the rest. Phone, email, birth dates, licences,
// VINs and addresses stay in the store, behind a login.
export function notice(rec, link, prefix, linkOnly = false, referral = null) {
  const how = linkOnly
    ? 'This link opens the client’s details without a login — do not forward this email.'
    : 'Sign-in required.';
  const name = rec.first_name + ' ' + rec.last_name;
  const subject = (prefix || '') + 'New quote request ' + rec.id + ' — ' + LINE_EN[rec.line] + ' — ' + name;
  const rows = [
    ['Request number', rec.id],
    ['Received', elPaso(rec.created_at) + ' (El Paso time)'],
    ['Client', name],
    ['Insurance', LINE_EN[rec.line]],
    ...coverageRow(rec),
    ['Client’s language', rec.lang === 'es' ? 'Spanish' : 'English'],
    ['Quote-related text messages', rec.sms_consent ? 'Agreed' : 'Declined'],
    ['Promotions (email and text)', rec.marketing_consent ? 'Agreed' : 'Declined'],
  ];
  const text = (prefix ? 'THIS IS A STAGING TEST — not a real client.\n\n' : '')
    + rows.map((r) => r[0] + ': ' + r[1]).join('\n')
    + '\n\nView the full request (' + how.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()) + '):\n' + link
    + '\n\n' + (referral ? 'Referral\n' + referral.map((r) => '  ' + r[0] + ': ' + r[1]).join('\n') + '\n\n' : '')
    + 'For security, this email does not include phone, date of birth, licenses, VIN or address.\n';
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#0E1726;max-width:560px">'
    + (prefix ? '<p style="background:#FFF4E0;color:#A15C00;padding:10px 12px;border-radius:8px"><b>STAGING TEST</b> — not a real client.</p>' : '')
    + '<h2 style="font-size:19px;margin:0 0 12px">New quote request</h2>'
    + '<table cellpadding="6" style="border-collapse:collapse">'
    + rows.map((r) => '<tr><td style="color:#5C6A80">' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b></td></tr>').join('')
    + '</table>'
    + (referral ? '<h3 style="font-size:15px;margin:18px 0 6px">Referral</h3><table cellpadding="6" style="border-collapse:collapse">'
      + referral.map((r) => '<tr><td style="color:#5C6A80">' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b></td></tr>').join('') + '</table>' : '')
    + '<p style="margin:20px 0"><a href="' + esc(link) + '" style="background:#1666ED;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">View the full request</a></p>'
    + '<p style="color:#5C6A80;font-size:13px">' + esc(how) + ' For security, this email does not include phone, date of birth, licenses, VIN or address.</p></div>';
  return { subject, text, html };
}

export async function sendMail(env, msg, idemKey, fetchImpl, opts = {}) {
  const to = opts.to || env.MAIL_TO || 'contact@safehouseins.com';
  const from = opts.from || env.MAIL_FROM;
  const replyTo = opts.replyTo;
  if (!from) refuse(503, 'mail-config');
  const provider = env.MAIL_PROVIDER || (env.RESEND_API_KEY ? 'resend' : 'cloudflare');
  let r;
  if (provider === 'resend') {
    if (!env.RESEND_API_KEY) refuse(503, 'mail-config');
    r = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify({ from, to: [to], subject: msg.subject, text: msg.text, html: msg.html, ...(replyTo ? { reply_to: replyTo } : {}),
        // Optional files, base64 ({ filename, content, contentType }): only the
        // careers notice uses them (the applicant's resume). The quote form
        // never sends any.
        ...(opts.attachments && opts.attachments.length ? { attachments: opts.attachments.map((a) => ({
          filename: a.filename, content: a.content, ...(a.contentType ? { content_type: a.contentType } : {}) })) } : {}) }),
    });
  } else {
    if (!env.CF_EMAIL_TOKEN || !env.CF_ACCOUNT_ID) refuse(503, 'mail-config');
    r = await fetchImpl('https://api.cloudflare.com/client/v4/accounts/' + env.CF_ACCOUNT_ID + '/email/sending/send', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.CF_EMAIL_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject: msg.subject, text: msg.text, html: msg.html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) {
    console.error('[quote-request] mail provider refused', provider, r.status);
    refuse(502, 'mail');
  }
}

// Today: the notice. Tomorrow: the AMS (and through it the rater), with the
// same record. Throws on failure so the visitor is never told "received".
async function deliver(env, rec, link, test, fetchImpl, referral) {
  if (test) return 'test';
  await sendMail(env, notice(rec, link, env.MAIL_SUBJECT_PREFIX || '', env.AGENT_LINK_ONLY === '1', referral), rec.idem_key + ':agency', fetchImpl);
  return 'sent';
}

// The customer's copy. Never throws: by now the agency has the request.
// Replies go to the agency, not to an unattended sender address.
async function confirm(env, rec, test, fetchImpl) {
  if (env.CUSTOMER_CONFIRMATION !== '1') return 'off';
  if (test) return 'test';
  // A form that emails any address it is given is a way to send mail from
  // safehouseins.com to strangers. Outside Staging it only does so behind
  // Turnstile, which keeps scripts from filling it in.
  if (!env.TURNSTILE_SECRET && env.ALLOW_TEST_HEADER !== '1') return 'needs-turnstile';
  try {
    // English for everyone, as the agency asked; CUSTOMER_EMAIL_LANG=auto sends
    // each customer the language they filled the form in.
    const lang = env.CUSTOMER_EMAIL_LANG === 'auto' ? rec.lang : 'en';
    const msg = customerEmail({ ...rec, lang }, { assetBase: env.ASSET_BASE || 'https://www.safehouseins.com', prefix: env.MAIL_SUBJECT_PREFIX || '' });
    await sendMail(env, msg, rec.idem_key + ':customer', fetchImpl, {
      to: rec.email, from: env.CUSTOMER_FROM || env.MAIL_FROM, replyTo: env.MAIL_TO || 'contact@safehouseins.com',
    });
    return 'sent';
  } catch (e) {
    return 'failed';
  }
}

// ----------------------------------------------------------------- handler ---
const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});

export async function config(env) {
  return json(200, { turnstileSiteKey: env.TURNSTILE_SITEKEY || null });
}

export async function submit(request, env, fetchImpl = fetch, waitUntil = null) {
  let id = null;
  // The AMS copy runs after the answer when the platform allows it
  // (waitUntil); without it — the tests — it is awaited first.
  const toAms = async (db, rec) => {
    if (!amsQuoteOn(env, rec) || rec.ams_status === 'sent') return;
    const p = syncQuoteAms(env, db, rec, fetchImpl).catch((e) => console.warn('[quote-request] ams', rec.id, e && e.message));
    if (waitUntil) waitUntil(p); else await p;
  };
  try {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    if (!origin || origin !== url.origin) refuse(403, 'origin');
    if (!/^application\/json/i.test(request.headers.get('Content-Type') || '')) refuse(415, 'type');
    const raw = await request.text();
    if (raw.length > MAX_BODY) refuse(413, 'size');
    let body;
    try { body = JSON.parse(raw); } catch (e) { refuse(400, 'json'); }

    // A field no person can see. Anything that fills it is a script: answer
    // as if it worked so it learns nothing, and keep and send nothing.
    if (body && typeof body.website === 'string' && body.website !== '') {
      return json(200, { ok: true, id: newId() });
    }

    if (!env.DB) refuse(503, 'store-config');
    const ip = request.headers.get('CF-Connecting-IP') || '';
    await turnstile(env, body && body.turnstile, ip, fetchImpl);
    const v = check(body);
    const test = env.QUOTE_TEST_MODE === '1'
      || (env.ALLOW_TEST_HEADER === '1' && request.headers.get('X-Quote-Test') === '1');

    const db = env.DB;
    await ensureSchema(db);

    // The same press, again: answer with the first request's number. If its
    // notice never went out, this is the retry that sends it.
    let rec = await db.prepare('SELECT * FROM quote_requests WHERE idem_key = ?').bind(v.idemKey).first();

    if (!rec) {
      const now = new Date().toISOString();
      const hour = new Date(Date.now() - 3600e3).toISOString();
      const ipHash = await sha256((env.HASH_SALT || 'safehouse-quote') + '|' + ip);
      const counts = await db.batch([
        db.prepare('SELECT COUNT(*) AS n FROM quote_requests WHERE ip_hash = ? AND created_at > ?').bind(ipHash, hour),
        db.prepare('SELECT COUNT(*) AS n FROM quote_requests WHERE created_at > ?').bind(hour),
      ]);
      const n = (i) => Number(((counts[i].results || [])[0] || {}).n || 0);
      if (n(0) >= PER_IP_HOUR || n(1) >= SITE_HOUR) refuse(429, 'rate');

      rec = {
        id: newId(), idem_key: v.idemKey, created_at: now, line: v.line, lang: v.lang,
        first_name: v.firstName, last_name: v.lastName, email: v.email, phone: v.phone,
        form_json: v.formJson,
        notice_text: v.notice.text, notice_version: v.notice.version, notice_at: now,
        sms_consent: v.sms.accepted ? 1 : 0, sms_text: v.sms.accepted ? v.sms.text : null, sms_at: v.sms.accepted ? now : null,
        marketing_consent: v.marketing.accepted ? 1 : 0, marketing_text: v.marketing.text,
        marketing_version: v.marketing.version, marketing_at: v.marketing.accepted ? now : null,
        ip_hash: ipHash, delivery: 'pending', attempts: 0, is_test: test ? 1 : 0, view_key: newKey(),
        origin_json: v.origin ? JSON.stringify(v.origin) : null,
      };
      const cols = Object.keys(rec);
      await db.prepare('INSERT INTO quote_requests (' + cols.join(',') + ') VALUES (' + cols.map(() => '?').join(',') + ')')
        .bind(...cols.map((c) => rec[c])).run();
      // Each request is attributed on its own, when it is sent — never
      // inherited from an earlier request by the same person.
      try {
        await attribute(env, db, {
          requestId: rec.id, cookieHeader: request.headers.get('Cookie'), clientAnswer: body.referral,
          phone: rec.phone, email: rec.email,
        });
      } catch (e) { console.warn('[quote-request] attribution failed', rec.id, e && e.message); }
    }
    id = rec.id;
    if (rec.delivery === 'sent' || rec.delivery === 'test') {
      await toAms(db, rec);
      return json(200, { ok: true, id, confirmation: rec.customer_delivery === 'sent' });
    }

    const link = url.origin + '/agent/requests/' + rec.id
      + (env.AGENT_LINK_ONLY === '1' ? '?k=' + rec.view_key : '');
    let referral = null;
    try {
      const a = await db.prepare('SELECT * FROM request_attribution WHERE request_id = ?').bind(rec.id).first();
      referral = await describe(db, a);
    } catch (e) { referral = null; }
    let status;
    try { status = await deliver(env, rec, link, !!rec.is_test, fetchImpl, referral); }
    catch (e) {
      await db.prepare("UPDATE quote_requests SET delivery = 'failed', attempts = attempts + 1 WHERE id = ?").bind(rec.id).run();
      throw e;
    }
    await db.prepare('UPDATE quote_requests SET delivery = ?, delivered_at = ?, attempts = attempts + 1 WHERE id = ?')
      .bind(status, new Date().toISOString(), rec.id).run();
    const cust = await confirm(env, rec, !!rec.is_test, fetchImpl);
    await db.prepare('UPDATE quote_requests SET customer_delivery = ?, customer_delivered_at = ? WHERE id = ?')
      .bind(cust, cust === 'sent' ? new Date().toISOString() : null, rec.id).run();
    console.log('[quote-request]', rec.id, status, 'customer:' + cust);
    await toAms(db, rec);
    return json(200, { ok: true, id, confirmation: cust === 'sent' });
  } catch (e) {
    if (e instanceof Refusal) {
      console.warn('[quote-request] refused', e.code, id || '');
      return json(e.status, { ok: false, error: e.code });
    }
    console.error('[quote-request] failed', id || '', e && e.message);
    return json(500, { ok: false, error: 'server' });
  }
}
