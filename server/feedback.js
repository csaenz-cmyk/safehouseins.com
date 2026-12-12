// Feedback from a customer, from the link the agency sends them:
// safehouseins.com/review (and /es/review).
//
//   POST /api/feedback   JSON: verdict ('good' | 'bad'), stars (1–5), comment,
//                        name, phone, callMe, agent (the ?a= of the link),
//                        lang, turnstile, website (honeypot), idemKey
//                        -> { ok, id }
//
// What is typed here is PRIVATE: nothing here posts anywhere public. After
// answering, the page offers EVERY customer the agency's Google review link
// (tools/genreview.py, GOOGLE_REVIEW), to write a review there themselves —
// never only the happy ones: that is "review gating", which Google's rules
// forbid. No Yelp: Yelp forbids asking for reviews at all.
//
// What it does: saves the answer in D1 (table `feedback`), and tells
// contact@safehouseins.com (FEEDBACK_TO) about every "bad" one — or every
// answer with FEEDBACK_NOTIFY=all — with the number, the verdict, the stars,
// the name and a link to the panel (Reseñas). Never the comment or the phone:
// those stay behind the sign-in, like every other notice this site sends.
//
// Same guards as the other forms: same-site only, size cap, honeypot,
// Turnstile when configured, one answer per idempotency key, and a limit per
// connection (PER_IP_HOUR) and per site (SITE_HOUR). A test answer
// (X-Quote-Test where ALLOW_TEST_HEADER is set, or QUOTE_TEST_MODE) is saved
// and marked, and no email goes.

import { Refusal, sendMail, turnstile, sha256 } from './quote-request.js';

const refuse = (status, code) => { throw new Refusal(status, code); };
const PER_IP_HOUR = 6;
const SITE_HOUR = 200;
const IDEM = /^[A-Za-z0-9_-]{16,64}$/;
export const FB_ID = /^FB-\d{6}-[A-Z0-9]{6}$/;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS feedback (
     id TEXT PRIMARY KEY,
     idem_key TEXT NOT NULL UNIQUE,
     created_at TEXT NOT NULL,
     lang TEXT NOT NULL,
     verdict TEXT NOT NULL,
     stars INTEGER NOT NULL,
     comment TEXT NOT NULL DEFAULT '',
     name TEXT NOT NULL DEFAULT '',
     phone TEXT NOT NULL DEFAULT '',
     call_me INTEGER NOT NULL DEFAULT 0,
     agent TEXT NOT NULL DEFAULT '',
     ip_hash TEXT NOT NULL,
     is_test INTEGER NOT NULL DEFAULT 0,
     notice_status TEXT NOT NULL DEFAULT 'pending',
     notice_at TEXT,
     handled_at TEXT,
     handled_by TEXT,
     handled_note TEXT
   )`,
  'CREATE INDEX IF NOT EXISTS feedback_created ON feedback (created_at)',
  'CREATE INDEX IF NOT EXISTS feedback_ip ON feedback (ip_hash, created_at)',
];
const ready = new WeakMap();
export function ensureFeedbackSchema(db) {
  if (!ready.has(db)) ready.set(db, db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e) => { ready.delete(db); throw e; }));
  return ready.get(db);
}

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function rand(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => ALPHA[x % ALPHA.length]).join(''); }
export function newFeedbackId(now = new Date()) {
  const d = now.toISOString();
  return 'FB-' + d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10) + '-' + rand(6);
}
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);

// What the server needs to trust. "Bad" asks why: an unhappy answer with no
// reason is one nobody can act on.
export function checkFeedback(d) {
  if (!d || typeof d !== 'object') refuse(400, 'body');
  const verdict = d.verdict === 'good' ? 'good' : d.verdict === 'bad' ? 'bad' : refuse(400, 'verdict');
  const stars = Number(d.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) refuse(400, 'stars');
  const comment = clean(d.comment, 2000);
  if (verdict === 'bad' && comment.length < 3) refuse(400, 'comment');
  const name = clean(d.name, 120).replace(/\s+/g, ' ');
  const phone = clean(d.phone, 30);
  const digits = phone.replace(/\D/g, '');
  if (phone && (digits.length < 10 || digits.length > 15)) refuse(400, 'phone');
  const callMe = d.callMe === true && verdict === 'bad';
  if (callMe && !phone) refuse(400, 'phone');
  const agent = /^[a-z0-9-]{1,60}$/.test(String(d.agent || '')) ? String(d.agent) : '';
  return { verdict, stars, comment, name, phone, callMe, agent, lang: d.lang === 'es' ? 'es' : 'en' };
}

// ----------------------------------------------------------------- notice ---
export function feedbackNotice(rec, link, prefix) {
  const good = rec.verdict === 'good';
  const starsTxt = '★'.repeat(rec.stars) + '☆'.repeat(5 - rec.stars);
  const who = rec.name || 'No name given';
  const subject = (prefix || '') + (good ? 'Feedback ' : 'Unhappy customer ') + rec.id + ' — ' + rec.stars + '/5 — ' + who;
  const rows = [['Number', rec.id], ['Answer', good ? 'Good' : 'Bad'], ['Stars', starsTxt + ' (' + rec.stars + '/5)'], ['Name', who],
    ['Wants a call', rec.call_me ? 'Yes' : 'No'], ['Language', rec.lang === 'es' ? 'Spanish' : 'English']];
  const text = (good ? 'A customer left feedback' : 'A customer said the service was bad') + ' through safehouseins.com/review.\n\n'
    + rows.map(([k, v]) => k + ': ' + v).join('\n') + '\n\nRead it in the panel (sign-in required):\n' + link + '\n\n'
    + 'What they wrote and their phone are in the panel, not in this email.\n';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const html = '<div style="font-family:Arial,sans-serif;color:#0E1726;max-width:560px">'
    + '<h2 style="color:' + (good ? '#0A2148' : '#B42318') + ';margin:0 0 12px">' + (good ? 'Customer feedback' : 'Unhappy customer') + '</h2>'
    + '<table style="border-collapse:collapse;font-size:14px">'
    + rows.map(([k, v]) => '<tr><td style="padding:6px 14px 6px 0;color:#5C6A80">' + k + '</td><td style="padding:6px 0;font-weight:bold">' + esc(v) + '</td></tr>').join('')
    + '</table><p style="margin:22px 0"><a href="' + esc(link) + '" style="background:#1666ED;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Read it in the panel</a></p>'
    + '<p style="color:#5C6A80;font-size:13px">Sign-in required. What they wrote and their phone are in the panel, not in this email.</p></div>';
  return { subject, text, html };
}

export async function tellFeedback(env, db, rec, origin, fetchImpl = fetch) {
  let status;
  if (rec.is_test) status = 'test';
  else if (rec.verdict === 'good' && env.FEEDBACK_NOTIFY !== 'all') status = 'not-needed';
  else {
    try {
      await sendMail(env, feedbackNotice(rec, origin + '/admin#review/' + rec.id, env.MAIL_SUBJECT_PREFIX || ''), rec.idem_key + ':feedback', fetchImpl,
        { to: env.FEEDBACK_TO || 'contact@safehouseins.com', from: env.FEEDBACK_FROM || env.MAIL_FROM });
      status = 'sent';
    } catch (e) { status = 'failed'; }
  }
  await db.prepare('UPDATE feedback SET notice_status = ?, notice_at = ? WHERE id = ?').bind(status, new Date().toISOString(), rec.id).run();
  return status;
}

// ----------------------------------------------------------------- handler ---
const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});

export async function feedback(request, env, fetchImpl = fetch) {
  try {
    if (request.method !== 'POST') refuse(405, 'method');
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    if (!origin || origin !== url.origin) refuse(403, 'origin');
    if (!/^application\/json/i.test(request.headers.get('Content-Type') || '')) refuse(415, 'type');
    const raw = await request.text();
    if (raw.length > 16 * 1024) refuse(413, 'size');
    let d; try { d = JSON.parse(raw); } catch (e) { refuse(400, 'json'); }
    if (d && typeof d.website === 'string' && d.website !== '') return json(200, { ok: true, id: newFeedbackId() });
    if (!env.DB) refuse(503, 'store-config');
    const ip = request.headers.get('CF-Connecting-IP') || '';
    await turnstile(env, d && d.turnstile, ip, fetchImpl);
    if (!IDEM.test(String((d && d.idemKey) || ''))) refuse(400, 'idem');
    const v = checkFeedback(d);
    const db = env.DB;
    await ensureFeedbackSchema(db);
    let rec = await db.prepare('SELECT * FROM feedback WHERE idem_key = ?').bind(d.idemKey).first();
    if (!rec) {
      const hour = new Date(Date.now() - 3600e3).toISOString();
      const ipHash = await sha256((env.HASH_SALT || 'safehouse-quote') + '|feedback|' + ip);
      const counts = await db.batch([
        db.prepare('SELECT COUNT(*) AS n FROM feedback WHERE ip_hash = ? AND created_at > ?').bind(ipHash, hour),
        db.prepare('SELECT COUNT(*) AS n FROM feedback WHERE created_at > ?').bind(hour),
      ]);
      const n = (i) => Number(((counts[i].results || [])[0] || {}).n || 0);
      if (n(0) >= PER_IP_HOUR || n(1) >= SITE_HOUR) refuse(429, 'rate');
      const test = env.QUOTE_TEST_MODE === '1' || (env.ALLOW_TEST_HEADER === '1' && request.headers.get('X-Quote-Test') === '1');
      rec = { id: newFeedbackId(), idem_key: d.idemKey, created_at: new Date().toISOString(), lang: v.lang, verdict: v.verdict, stars: v.stars,
        comment: v.comment, name: v.name, phone: v.phone, call_me: v.callMe ? 1 : 0, agent: v.agent, ip_hash: ipHash, is_test: test ? 1 : 0 };
      const cols = Object.keys(rec);
      await db.prepare('INSERT INTO feedback (' + cols.join(',') + ') VALUES (' + cols.map(() => '?').join(',') + ')').bind(...cols.map((c) => rec[c])).run();
      rec.notice_status = 'pending';
    }
    if (rec.notice_status === 'pending' || rec.notice_status === 'failed') await tellFeedback(env, db, rec, url.origin, fetchImpl);
    console.log('[feedback]', rec.id, rec.verdict, rec.stars);
    return json(200, { ok: true, id: rec.id });
  } catch (e) {
    if (e instanceof Refusal) return json(e.status, { ok: false, error: e.code });
    console.error('[feedback] failed', e && e.message);
    return json(500, { ok: false, error: 'server' });
  }
}
