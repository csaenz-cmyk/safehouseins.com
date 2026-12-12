// Documents a client sends us from safehouseins.com/upload (and /es/upload):
// photos of the car, the registration, an insurance card, a PDF the agent
// asked for.
//
//   POST /api/documents/start    JSON: name, policy, phone, note, lang,
//                                turnstile, website (honeypot), idemKey
//                                -> { id, token }
//   POST /api/documents/file     multipart: id, token, file   (one file per call)
//   POST /api/documents/finish   JSON: id, token -> the agency is told
//
// One file per request, so there is no practical limit on how many a client
// sends (MAX_FILES per submission, as a guard against abuse) and no file
// rides in a body near the platform's limit. Each file:
//   - at most MAX_FILE bytes (10 MB, the limit of the AMS document store) — a phone photo is 2–5 MB, the page
//     shrinks large photos before sending, and a scanned PDF fits;
//   - checked by its bytes, not its name: JPEG, PNG, WebP, HEIC/HEIF or PDF;
//   - stored privately: in the R2 bucket bound as DOCS when there is one,
//     otherwise in D1 in pieces under the 2 MB row limit (as the careers
//     resumes are). Never reachable by a public link: only the owner's panel
//     (Cloudflare Access on Live) opens or downloads it.
//
// The token from /start is a random 32-character secret, stored as a hash. It
// is good for UPLOAD_HOURS and only for its own submission, so nobody can add
// files to someone else's.
//
// The notice to the agency holds the submission number, the name, how many
// files and a link to the panel. Never the files, the policy number or the
// note: those stay behind the sign-in.

import { Refusal, sendMail, turnstile, sha256 } from './quote-request.js';

const refuse = (status, code) => { throw new Refusal(status, code); };
export const MAX_FILE = 10 * 1024 * 1024;
export const MAX_FILES = 60;
export const MAX_TOTAL = 400 * 1024 * 1024;
const MAX_BODY = MAX_FILE + 64 * 1024;
const CHUNK = 900 * 1024;
const UPLOAD_HOURS = 6;
const PER_IP_HOUR = 8;
const SITE_HOUR = 120;
const IDEM = /^[A-Za-z0-9_-]{16,64}$/;
const ID = /^DU-\d{6}-[A-Z0-9]{6}$/;
const TOKEN = /^[A-Za-z0-9_-]{32}$/;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS doc_uploads (
     id TEXT PRIMARY KEY,
     idem_key TEXT NOT NULL UNIQUE,
     token_hash TEXT NOT NULL,
     created_at TEXT NOT NULL,
     finished_at TEXT,
     lang TEXT NOT NULL,
     name TEXT NOT NULL,
     policy TEXT NOT NULL DEFAULT '',
     phone TEXT NOT NULL DEFAULT '',
     note TEXT NOT NULL DEFAULT '',
     files INTEGER NOT NULL DEFAULT 0,
     bytes INTEGER NOT NULL DEFAULT 0,
     status TEXT NOT NULL DEFAULT 'open',
     handled_at TEXT,
     handled_by TEXT,
     ip_hash TEXT NOT NULL,
     is_test INTEGER NOT NULL DEFAULT 0,
     notice_status TEXT NOT NULL DEFAULT 'pending',
     notice_at TEXT,
     notice_error TEXT,
     ams_status TEXT,
     ams_at TEXT,
     ams_error TEXT
   )`,
  'CREATE INDEX IF NOT EXISTS doc_uploads_created ON doc_uploads (created_at)',
  `CREATE TABLE IF NOT EXISTS doc_files (
     upload_id TEXT NOT NULL,
     n INTEGER NOT NULL,
     name TEXT NOT NULL,
     mime TEXT NOT NULL,
     size INTEGER NOT NULL,
     store TEXT NOT NULL,
     obj_key TEXT,
     chunks INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL,
     ams_at TEXT,
     PRIMARY KEY (upload_id, n)
   )`,
  `CREATE TABLE IF NOT EXISTS doc_chunks (
     upload_id TEXT NOT NULL, n INTEGER NOT NULL, part INTEGER NOT NULL, bytes BLOB NOT NULL,
     PRIMARY KEY (upload_id, n, part)
   )`,
];
// Columns added after the tables first went to a preview. ADD COLUMN on one
// that is already there fails; that failure is the "already done".
const LATER = [
  'ALTER TABLE doc_uploads ADD COLUMN ams_status TEXT', 'ALTER TABLE doc_uploads ADD COLUMN ams_at TEXT',
  'ALTER TABLE doc_uploads ADD COLUMN ams_error TEXT', 'ALTER TABLE doc_files ADD COLUMN ams_at TEXT',
];
const ready = new WeakMap();
export function ensureDocsSchema(db) {
  if (!ready.has(db)) {
    ready.set(db, db.batch(SCHEMA.map((s) => db.prepare(s)))
      .then(async () => { for (const q of LATER) await db.prepare(q).run().catch(() => {}); })
      .catch((e) => { ready.delete(db); throw e; }));
  }
  return ready.get(db);
}

// ------------------------------------------------------------------ files ---
// What a file is, from its first bytes. The name a phone gives it is not
// trusted: a renamed .exe is refused here whatever it is called.
export function fileKind(b) {
  const at = (i, ...v) => v.every((x, k) => b[i + k] === x);
  if (b.length < 12) return null;
  if (at(0, 0xFF, 0xD8, 0xFF)) return { mime: 'image/jpeg', ext: 'jpg' };
  if (at(0, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return { mime: 'image/png', ext: 'png' };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { mime: 'image/webp', ext: 'webp' };
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2D)) return { mime: 'application/pdf', ext: 'pdf' };
  if (at(4, 0x66, 0x74, 0x79, 0x70)) {           // ISO box "ftyp": HEIC / HEIF from an iPhone
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand)) return { mime: 'image/heic', ext: 'heic' };
  }
  return null;
}
export function safeName(n, ext) {
  const base = String(n || 'document').replace(/\.[^.]*$/, '').normalize('NFKD').replace(/[^\w\- ]+/g, '').trim()
    .replace(/\s+/g, '-').slice(0, 60) || 'document';
  return base + '.' + ext;
}
// Each R2 object gets its own random name, so two sends at once can never
// write over each other's bytes.
const r2Key = (id, n) => 'uploads/' + id + '/' + n + '-' + rand(12, ALPHA);

async function putFile(env, db, id, n, bytes) {
  if (env.DOCS) {
    const key = r2Key(id, n);
    await env.DOCS.put(key, bytes);
    return { store: 'r2', key, chunks: 0, stmts: [] };
  }
  const stmts = [];
  let part = 0;
  for (let o = 0; o < bytes.length; o += CHUNK, part++) {
    stmts.push(db.prepare('INSERT INTO doc_chunks (upload_id, n, part, bytes) VALUES (?, ?, ?, ?)').bind(id, n, part, bytes.subarray(o, o + CHUNK)));
  }
  return { store: 'd1', key: null, chunks: part, stmts };
}

// The bytes of one file, for the panel. null when it is missing or damaged.
export async function readFile(env, db, id, n) {
  const f = await db.prepare('SELECT * FROM doc_files WHERE upload_id = ? AND n = ?').bind(id, n).first();
  if (!f) return null;
  let bytes;
  if (f.store === 'r2') {
    if (!env.DOCS) return null;
    const o = await env.DOCS.get(f.obj_key);
    if (!o) return null;
    bytes = new Uint8Array(await o.arrayBuffer());
  } else {
    const { results } = await db.prepare('SELECT bytes FROM doc_chunks WHERE upload_id = ? AND n = ? ORDER BY part').bind(id, n).all();
    const parts = (results || []).map((r) => new Uint8Array(r.bytes));
    bytes = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
    let o = 0;
    for (const p of parts) { bytes.set(p, o); o += p.length; }
  }
  if (bytes.length !== f.size) return null;
  return { name: f.name, mime: f.mime, bytes };
}

// A whole submission and its files, gone. From the panel only.
export async function removeUpload(env, db, id) {
  const { results } = await db.prepare('SELECT n, store, obj_key FROM doc_files WHERE upload_id = ?').bind(id).all();
  if (env.DOCS) for (const f of results || []) if (f.store === 'r2' && f.obj_key) await env.DOCS.delete(f.obj_key);
  await db.batch([
    db.prepare('DELETE FROM doc_chunks WHERE upload_id = ?').bind(id),
    db.prepare('DELETE FROM doc_files WHERE upload_id = ?').bind(id),
    db.prepare('DELETE FROM doc_uploads WHERE id = ?').bind(id),
  ]);
}

// ------------------------------------------------------------------- misc ---
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function rand(n, alphabet) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, (x) => alphabet[x % alphabet.length]).join('');
}
export function newUploadId(now = new Date()) {
  const d = now.toISOString();
  return 'DU-' + d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10) + '-' + rand(6, ALPHA);
}
const newToken = () => rand(32, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-');
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);

export function checkFields(d) {
  if (!d || typeof d !== 'object') refuse(400, 'body');
  const name = clean(d.name, 120).replace(/\s+/g, ' ');
  if (name.length < 2) refuse(400, 'name');
  const policy = clean(d.policy, 40).replace(/\s+/g, ' ');
  if (policy && !/^[A-Za-z0-9 .\/-]{2,40}$/.test(policy)) refuse(400, 'policy');
  const phone = clean(d.phone, 30);
  const digits = phone.replace(/\D/g, '');
  if (phone && (digits.length < 10 || digits.length > 15)) refuse(400, 'phone');
  const note = clean(d.note, 2000);
  return { name, policy, phone, note, lang: d.lang === 'es' ? 'es' : 'en' };
}

const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});
const isTest = (env, request) => env.QUOTE_TEST_MODE === '1' || (env.ALLOW_TEST_HEADER === '1' && request.headers.get('X-Quote-Test') === '1');

async function openUpload(db, id, token) {
  if (!ID.test(String(id || '')) || !TOKEN.test(String(token || ''))) refuse(403, 'token');
  const rec = await db.prepare('SELECT * FROM doc_uploads WHERE id = ?').bind(id).first();
  if (!rec || rec.token_hash !== await sha256(token)) refuse(403, 'token');
  if (Date.parse(rec.created_at) < Date.now() - UPLOAD_HOURS * 3600e3) refuse(410, 'expired');
  return rec;
}

// ----------------------------------------------------------------- notice ---
export function notice(rec, link, prefix) {
  const subject = (prefix || '') + 'Documents received ' + rec.id + ' — ' + rec.name + ' — ' + rec.files + (rec.files === 1 ? ' file' : ' files');
  const text = 'A client sent documents through safehouseins.com/upload.\n\n'
    + 'Number: ' + rec.id + '\nName: ' + rec.name + '\nFiles: ' + rec.files + '\nLanguage: ' + (rec.lang === 'es' ? 'Spanish' : 'English') + '\n\n'
    + 'Open them in the panel (sign-in required):\n' + link + '\n\n'
    + 'The files, the policy number and the note are in the panel, not in this email.\n';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const html = '<div style="font-family:Arial,sans-serif;color:#0E1726;max-width:560px">'
    + '<h2 style="color:#0A2148;margin:0 0 12px">Documents received</h2>'
    + '<table style="border-collapse:collapse;font-size:14px">'
    + [['Number', rec.id], ['Name', rec.name], ['Files', String(rec.files)], ['Language', rec.lang === 'es' ? 'Spanish' : 'English']]
      .map(([k, v]) => '<tr><td style="padding:6px 14px 6px 0;color:#5C6A80">' + k + '</td><td style="padding:6px 0;font-weight:bold">' + esc(v) + '</td></tr>').join('')
    + '</table><p style="margin:22px 0"><a href="' + esc(link) + '" style="background:#1666ED;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Open the documents</a></p>'
    + '<p style="color:#5C6A80;font-size:13px">Sign-in required. The files, the policy number and the note are in the panel, not in this email.</p></div>';
  return { subject, text, html };
}

async function tell(env, db, rec, origin, fetchImpl) {
  const link = origin + '/admin#doc/' + rec.id;
  let status, error = null;
  if (rec.is_test) status = 'test';
  else {
    try {
      await sendMail(env, notice(rec, link, env.MAIL_SUBJECT_PREFIX || ''), rec.idem_key + ':docs-notice', fetchImpl,
        { to: env.DOCS_TO || 'contact@safehouseins.com', from: env.DOCS_FROM || env.MAIL_FROM });
      status = 'sent';
    } catch (e) { status = 'failed'; error = e instanceof Refusal ? e.code : 'error'; }
  }
  await db.prepare('UPDATE doc_uploads SET notice_status = ?, notice_at = ?, notice_error = ? WHERE id = ?')
    .bind(status, new Date().toISOString(), error, rec.id).run();
  return status;
}
export { tell as deliver };

// -------------------------------------------------------------------- AMS ---
// The agency's AMS (agentlogin.safehouseins.com, functions/web-docs.js there)
// gets each file as it arrives and, at the end, one review task. Only when
// AMS_DOCS_URL and AMS_DOCS_SECRET are set, and never for a test send. The AMS
// does not file anything under a client on its own: what the client typed
// does not prove whose file it is, so an agent confirms it there.
// Sending to the AMS never holds up the client: it runs after the answer
// (waitUntil), and a file it missed is sent again at the finish or from the
// panel ("Reenviar al AMS").
export const amsOn = (env, rec) => !!(env.AMS_DOCS_URL && env.AMS_DOCS_SECRET && rec && !rec.is_test);
const amsUrl = (env, step) => env.AMS_DOCS_URL.replace(/\/+$/, '') + '?step=' + step;

async function amsFile(env, db, rec, f, fetchImpl) {
  const got = await readFile(env, db, rec.id, f.n);
  if (!got) throw new Error('missing');
  const fd = new FormData();
  fd.append('id', rec.id); fd.append('n', String(f.n)); fd.append('name', f.name);
  fd.append('file', new Blob([got.bytes], { type: got.mime }), f.name);
  const r = await fetchImpl(amsUrl(env, 'file'), { method: 'POST', headers: { 'x-site-secret': env.AMS_DOCS_SECRET }, body: fd });
  if (!r.ok) throw new Error('ams-file-' + r.status);
  await db.prepare('UPDATE doc_files SET ams_at = ? WHERE upload_id = ? AND n = ?').bind(new Date().toISOString(), rec.id, f.n).run();
}

// Everything still missing, then the task. Safe to run twice: the AMS keeps
// one copy per file and one task per submission.
export async function syncAms(env, db, rec, fetchImpl = fetch) {
  if (!amsOn(env, rec)) return 'off';
  let status = 'sent', error = null;
  try {
    const { results } = await db.prepare('SELECT n, name, mime, size, ams_at FROM doc_files WHERE upload_id = ? ORDER BY n').bind(rec.id).all();
    const files = results || [];
    for (const f of files) if (!f.ams_at) await amsFile(env, db, rec, f, fetchImpl);
    const r = await fetchImpl(amsUrl(env, 'finish'), {
      method: 'POST', headers: { 'x-site-secret': env.AMS_DOCS_SECRET, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: rec.id, name: rec.name, policy: rec.policy, phone: rec.phone, note: rec.note, lang: rec.lang,
        files: files.map((f) => ({ n: f.n, name: f.name, mime: f.mime, size: f.size })) }),
    });
    if (!r.ok) throw new Error('ams-finish-' + r.status);
  } catch (e) { status = 'failed'; error = String((e && e.message) || 'error').slice(0, 80); console.warn('[documents] ams', rec.id, error); }
  await db.prepare('UPDATE doc_uploads SET ams_status = ?, ams_at = ?, ams_error = ? WHERE id = ?').bind(status, new Date().toISOString(), error, rec.id).run();
  return status;
}

// --------------------------------------------------------------- handlers ---
function sameSite(request) {
  const origin = request.headers.get('Origin');
  return origin && origin === new URL(request.url).origin;
}

async function start(request, env, fetchImpl) {
  if (!/^application\/json/i.test(request.headers.get('Content-Type') || '')) refuse(415, 'type');
  if (Number(request.headers.get('Content-Length') || 0) > 16 * 1024) refuse(413, 'size');
  const d = await request.json().catch(() => refuse(400, 'body'));
  if (String(d.website || '') !== '') return json(200, { ok: true, id: newUploadId(), token: newToken() });
  const db = env.DB;
  const ip = request.headers.get('CF-Connecting-IP') || '';
  await turnstile(env, d.turnstile, ip, fetchImpl);
  if (!IDEM.test(String(d.idemKey || ''))) refuse(400, 'idem');
  const v = checkFields(d);
  await ensureDocsSchema(db);
  const old = await db.prepare('SELECT id FROM doc_uploads WHERE idem_key = ?').bind(d.idemKey).first();
  if (old) refuse(409, 'again');               // the page always starts a new key; a replay gets no token
  const hour = new Date(Date.now() - 3600e3).toISOString();
  const ipHash = await sha256((env.HASH_SALT || 'safehouse-quote') + '|docs|' + ip);
  const counts = await db.batch([
    db.prepare('SELECT COUNT(*) AS n FROM doc_uploads WHERE ip_hash = ? AND created_at > ?').bind(ipHash, hour),
    db.prepare('SELECT COUNT(*) AS n FROM doc_uploads WHERE created_at > ?').bind(hour),
  ]);
  const n = (i) => Number(((counts[i].results || [])[0] || {}).n || 0);
  if (n(0) >= PER_IP_HOUR || n(1) >= SITE_HOUR) refuse(429, 'rate');
  const token = newToken();
  const rec = { id: newUploadId(), idem_key: d.idemKey, token_hash: await sha256(token), created_at: new Date().toISOString(),
    lang: v.lang, name: v.name, policy: v.policy, phone: v.phone, note: v.note, ip_hash: ipHash, is_test: isTest(env, request) ? 1 : 0 };
  const cols = Object.keys(rec);
  await db.prepare('INSERT INTO doc_uploads (' + cols.join(',') + ') VALUES (' + cols.map(() => '?').join(',') + ')').bind(...cols.map((c) => rec[c])).run();
  return json(200, { ok: true, id: rec.id, token, maxFile: MAX_FILE, maxFiles: MAX_FILES });
}

async function file(request, env, fetchImpl, later) {
  if (!/^multipart\/form-data/i.test(request.headers.get('Content-Type') || '')) refuse(415, 'type');
  if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) refuse(413, 'file-size');
  let form;
  try { form = await request.formData(); } catch (e) { refuse(400, 'body'); }
  const db = env.DB;
  await ensureDocsSchema(db);
  const rec = await openUpload(db, form.get('id'), form.get('token'));
  if (rec.status !== 'open') refuse(409, 'closed');
  const f = form.get('file');
  if (!f || typeof f === 'string' || !f.size) refuse(400, 'file');
  if (f.size > MAX_FILE) refuse(413, 'file-size');
  if (rec.files >= MAX_FILES) refuse(413, 'too-many');
  if (rec.bytes + f.size > MAX_TOTAL) refuse(413, 'total-size');
  const bytes = new Uint8Array(await f.arrayBuffer());
  const kind = fileKind(bytes);
  if (!kind) refuse(415, 'file-type');
  const n = rec.files;
  const put = await putFile(env, db, rec.id, n, bytes);
  // Two files sent at once would take the same number: the second one's
  // insert fails on the key, the whole batch with it, and the page retries.
  try {
    await db.batch([
      ...put.stmts,
      db.prepare('INSERT INTO doc_files (upload_id, n, name, mime, size, store, obj_key, chunks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(rec.id, n, safeName(f.name, kind.ext), kind.mime, bytes.length, put.store, put.key, put.chunks, new Date().toISOString()),
      db.prepare('UPDATE doc_uploads SET files = files + 1, bytes = bytes + ? WHERE id = ?').bind(bytes.length, rec.id),
    ]);
  } catch (e) {
    if (put.key) await env.DOCS.delete(put.key).catch(() => {});
    if (/UNIQUE|PRIMARY|constraint/i.test(String(e && e.message))) refuse(409, 'busy');
    throw e;
  }
  if (amsOn(env, rec)) {
    later(amsFile(env, db, rec, { n, name: safeName(f.name, kind.ext) }, fetchImpl).catch((e) => console.warn('[documents] ams file', rec.id, n, e && e.message)));
  }
  return json(200, { ok: true, n, size: bytes.length, type: kind.mime });
}

async function finish(request, env, fetchImpl, later) {
  if (!/^application\/json/i.test(request.headers.get('Content-Type') || '')) refuse(415, 'type');
  const d = await request.json().catch(() => refuse(400, 'body'));
  const db = env.DB;
  await ensureDocsSchema(db);
  let rec = await openUpload(db, d.id, d.token);
  if (!rec.files) refuse(400, 'no-files');
  if (rec.status === 'open') {
    await db.prepare("UPDATE doc_uploads SET status = 'received', finished_at = ? WHERE id = ? AND status = 'open'").bind(new Date().toISOString(), rec.id).run();
    rec = await db.prepare('SELECT * FROM doc_uploads WHERE id = ?').bind(rec.id).first();
  }
  if (!['sent', 'test'].includes(rec.notice_status)) await tell(env, db, rec, new URL(request.url).origin, fetchImpl);
  if (amsOn(env, rec) && rec.ams_status !== 'sent') later(syncAms(env, db, rec, fetchImpl));
  return json(200, { ok: true, id: rec.id, files: rec.files });
}

// `waitUntil` is the Pages context's: work that runs after the answer. Tests
// pass their own, or none (then it simply runs before the answer).
export async function documents(request, env, fetchImpl = fetch, waitUntil = null) {
  const pending = [];
  const later = (p) => { if (waitUntil) waitUntil(p); else pending.push(p); };
  const url = new URL(request.url);
  const step = url.pathname.replace(/\/+$/, '').split('/').pop();
  try {
    if (request.method !== 'POST') refuse(405, 'method');
    if (!sameSite(request)) refuse(403, 'origin');
    if (!env.DB) refuse(503, 'store-config');
    if (step === 'start') return await start(request, env, fetchImpl);
    if (step === 'file') { const r = await file(request, env, fetchImpl, later); await Promise.all(pending); return r; }
    if (step === 'finish') { const r = await finish(request, env, fetchImpl, later); await Promise.all(pending); return r; }
    refuse(404, 'step');
  } catch (e) {
    if (e instanceof Refusal) { console.warn('[documents] refused', step, e.code); return json(e.status, { ok: false, error: e.code }); }
    console.error('[documents] failed', step, e && e.message);
    return json(500, { ok: false, error: 'server' });
  }
}
