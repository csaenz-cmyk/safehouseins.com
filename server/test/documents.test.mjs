// node --test server/test/
// Client documents (/upload): the three steps, what is refused, storage in D1
// and in R2, the notice, and the panel — against an in-memory database and a
// pretend mail provider. Nothing leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeD1 } from './fakes.mjs';
import { documents, fileKind, checkFields, MAX_FILE } from '../documents.js';
import { admin } from '../admin.js';

const HOST = 'https://staging-documentos.safehouse-site.pages.dev';
const jpeg = (size = 3000) => { const b = new Uint8Array(size); b.set([0xFF, 0xD8, 0xFF, 0xE0]); return b; };
const pdf = (size = 2000) => { const b = new Uint8Array(size); b.set([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31]); return b; };
const heic = () => { const b = new Uint8Array(4000); b.set([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]); return b; };

function env(over = {}) {
  return { DB: fakeD1(), HASH_SALT: 's', MAIL_FROM: 'Safe House Insurance <quotes@safehouseins.com>', RESEND_API_KEY: 'k',
    TURNSTILE_SECRET: 'ts', PANEL_MODE: 'staging', PANEL_PASSWORD: 'pw-for-tests-123', ...over };
}
function mailer() {
  const f = async (url, init) => {
    if (/turnstile/.test(url)) return new Response(JSON.stringify({ success: init.body.get('response') === 'good' }));
    f.sent.push({ body: JSON.parse(init.body), key: init.headers['Idempotency-Key'] });
    return new Response('{"id":"x"}');
  };
  f.sent = [];
  return f;
}
function fakeR2() {
  const m = new Map();
  return { m, put: async (k, v) => { m.set(k, new Uint8Array(v)); }, get: async (k) => (m.has(k) ? { arrayBuffer: async () => m.get(k).buffer } : null),
    delete: async (k) => { m.delete(k); } };
}
let n = 0;
const post = (e, f, step, body, headers = {}) => documents(new Request(HOST + '/api/documents/' + step, {
  method: 'POST', headers: { Origin: HOST, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }), e, f);
async function startUp(e, f, over = {}) {
  const r = await post(e, f, 'start', { name: 'Ana Ruiz', policy: 'TXA-1234', phone: '(915) 555-0101', note: 'Fotos del carro',
    lang: 'es', turnstile: 'good', website: '', idemKey: 'k-' + (++n) + '-abcdefghijklmnop', ...over });
  return { status: r.status, body: await r.json() };
}
async function sendFile(e, up, bytes, name = 'photo.jpg', origin = HOST) {
  const fd = new FormData(); fd.append('id', up.id); fd.append('token', up.token); fd.append('file', new Blob([bytes]), name);
  const r = await documents(new Request(HOST + '/api/documents/file', { method: 'POST', headers: { Origin: origin }, body: fd }), e);
  return { status: r.status, body: await r.json() };
}
async function panel(e) {
  const login = await admin(new Request(HOST + '/api/admin/login', { method: 'POST', headers: { 'X-Panel': '1', Origin: HOST, 'Content-Type': 'application/json' }, body: '{"password":"pw-for-tests-123"}' }), e);
  const cookie = login.headers.get('Set-Cookie').split(';')[0];
  return (path, init = {}, f) => admin(new Request(HOST + '/api/admin' + path, { ...init, headers: { Cookie: cookie, 'X-Panel': '1', Origin: HOST, 'Content-Type': 'application/json', ...(init.headers || {}) } }), e, f);
}

test('a file is known by its bytes, not its name', () => {
  assert.equal(fileKind(jpeg()).mime, 'image/jpeg');
  assert.equal(fileKind(pdf()).mime, 'application/pdf');
  assert.equal(fileKind(heic()).mime, 'image/heic');
  assert.equal(fileKind(new TextEncoder().encode('MZ this is an exe file')), null);
});

test('the fields: a name is required, the rest is optional but checked', () => {
  assert.throws(() => checkFields({ name: 'A' }));
  assert.equal(checkFields({ name: '  Ana   Ruiz ' }).name, 'Ana Ruiz');
  assert.throws(() => checkFields({ name: 'Ana', policy: '<script>' }));
  assert.throws(() => checkFields({ name: 'Ana', phone: '123' }));
  assert.equal(checkFields({ name: 'Ana', note: 'x'.repeat(5000) }).note.length, 2000);
});

test('start, three files, finish: stored, counted, and one thin notice', async () => {
  const e = env(), f = mailer();
  const s = await startUp(e, f);
  assert.equal(s.status, 200);
  assert.match(s.body.id, /^DU-\d{6}-[A-Z0-9]{6}$/);
  for (const [b, name] of [[jpeg(), 'front.jpg'], [pdf(), 'registration.pdf'], [heic(), 'IMG_0001.HEIC']]) {
    const r = await sendFile(e, s.body, b, name);
    assert.equal(r.status, 200, JSON.stringify(r.body));
  }
  const fin = await post(e, f, 'finish', { id: s.body.id, token: s.body.token });
  assert.equal(fin.status, 200);
  assert.equal((await fin.json()).files, 3);
  const rec = await e.DB.prepare('SELECT * FROM doc_uploads WHERE id = ?').bind(s.body.id).first();
  assert.equal(rec.status, 'received');
  assert.equal(rec.notice_status, 'sent');
  assert.equal(rec.lang, 'es');
  assert.equal(f.sent.length, 1);
  const mail = f.sent[0].body;
  assert.ok(mail.text.includes(HOST + '/admin#doc/' + s.body.id));
  assert.ok(!mail.text.includes('TXA-1234') && !mail.html.includes('TXA-1234'), 'no policy number in the email');
  assert.ok(!mail.text.includes('Fotos del carro') && !mail.text.includes('555-0101'), 'no note or phone in the email');
  assert.ok(!mail.attachments, 'no files in the email');
  // Finishing twice sends nothing more; adding after finish is refused.
  await post(e, f, 'finish', { id: s.body.id, token: s.body.token });
  assert.equal(f.sent.length, 1);
  assert.equal((await sendFile(e, s.body, jpeg())).status, 409);
});

test('refused: wrong token, wrong type, too big, another site, no files, bot, replay', async () => {
  const e = env(), f = mailer();
  const s = await startUp(e, f);
  assert.equal((await sendFile(e, { id: s.body.id, token: 'x'.repeat(32) }, jpeg())).status, 403);
  const bad = await sendFile(e, s.body, new TextEncoder().encode('#!/bin/sh echo hello world'), 'photo.jpg');
  assert.equal(bad.status, 415);
  assert.equal(bad.body.error, 'file-type');
  const big = await sendFile(e, s.body, jpeg(MAX_FILE + 10));
  assert.equal(big.status, 413);
  assert.equal((await sendFile(e, s.body, jpeg(), 'a.jpg', 'https://evil.example')).status, 403);
  assert.equal((await post(e, f, 'finish', { id: s.body.id, token: s.body.token })).status, 400, 'nothing to finish');
  assert.equal((await startUp(e, f, { turnstile: 'bad' })).status, 403);
  const key = 'replay-key-1234567890';
  assert.equal((await startUp(e, f, { idemKey: key })).status, 200);
  assert.equal((await startUp(e, f, { idemKey: key })).status, 409);
  // The honeypot gets a pretend answer and nothing is stored.
  const hp = await startUp(e, f, { website: 'http://spam' });
  assert.equal(hp.status, 200);
  assert.equal(await e.DB.prepare('SELECT id FROM doc_uploads WHERE id = ?').bind(hp.body.id).first(), null);
});

test('too many starts from one connection are refused', async () => {
  const e = env(), f = mailer();
  let last;
  for (let i = 0; i < 9; i++) last = await startUp(e, f);
  assert.equal(last.status, 429);
});

test('with an R2 bucket the bytes go there; the panel lists, serves, marks and deletes', async () => {
  const r2 = fakeR2(), e = env({ DOCS: r2 }), f = mailer();
  const s = await startUp(e, f);
  const big = jpeg(2 * 1024 * 1024); big[5000] = 7;
  await sendFile(e, s.body, big, 'Car photo (1).jpg');
  await sendFile(e, s.body, pdf(), 'reg.pdf');
  await post(e, f, 'finish', { id: s.body.id, token: s.body.token });
  assert.equal(r2.m.size, 2);
  assert.equal((await e.DB.prepare('SELECT COUNT(*) AS n FROM doc_chunks').first()).n, 0);

  const p = await panel(e);
  const list = await (await p('/documents?show=pending')).json();
  assert.equal(list.uploads.length, 1);
  assert.equal(list.pending, 1);
  const one = await (await p('/documents/' + s.body.id)).json();
  assert.equal(one.files.length, 2);
  assert.equal(one.files[0].name, 'Car-photo-1.jpg');
  assert.ok(!('token_hash' in one.upload) && !('ip_hash' in one.upload));
  const dl = await p('/documents/' + s.body.id + '/files/0?dl=1');
  assert.equal(dl.status, 200);
  assert.match(dl.headers.get('Content-Disposition'), /^attachment/);
  assert.match(dl.headers.get('Content-Security-Policy'), /sandbox/);
  const got = new Uint8Array(await dl.arrayBuffer());
  assert.equal(got.length, big.length);
  assert.equal(got[5000], 7);
  // Not without the sign-in.
  const anon = await admin(new Request(HOST + '/api/admin/documents/' + s.body.id + '/files/0'), e);
  assert.equal(anon.status, 401);

  assert.equal((await p('/documents/' + s.body.id + '/handled', { method: 'PUT', body: '{"handled":true}' })).status, 200);
  assert.equal((await (await p('/documents?show=pending')).json()).uploads.length, 0);
  assert.equal((await p('/documents/' + s.body.id, { method: 'DELETE' })).status, 200);
  assert.equal(r2.m.size, 0);
  assert.equal(await e.DB.prepare('SELECT id FROM doc_uploads WHERE id = ?').bind(s.body.id).first(), null);
});

test('without R2 a file larger than one row is kept in pieces and comes back whole', async () => {
  const e = env(), f = mailer();
  const s = await startUp(e, f);
  const big = jpeg(3 * 1024 * 1024 + 17); big[big.length - 1] = 9;
  assert.equal((await sendFile(e, s.body, big)).status, 200);
  assert.ok((await e.DB.prepare('SELECT COUNT(*) AS n FROM doc_chunks').first()).n >= 4);
  const p = await panel(e);
  const got = new Uint8Array(await (await p('/documents/' + s.body.id + '/files/0')).arrayBuffer());
  assert.equal(got.length, big.length);
  assert.equal(got[got.length - 1], 9);
});

test('with the AMS configured: each file and one task go there; a test send never does; a miss is resent', async () => {
  const ams = [];
  let down = false;
  const f = mailer();
  const both = async (url, init) => {
    if (String(url).startsWith('https://ams.test/')) {
      ams.push({ url, secret: init.headers['x-site-secret'], body: init.body });
      return down ? new Response('{}', { status: 502 }) : new Response('{"ok":true}');
    }
    return f(url, init);
  };
  const e = env({ AMS_DOCS_URL: 'https://ams.test/web-docs', AMS_DOCS_SECRET: 'shh' });
  const s = await startUp(e, both);
  const fd = (bytes) => { const x = new FormData(); x.append('id', s.body.id); x.append('token', s.body.token); x.append('file', new Blob([bytes]), 'a.jpg'); return x; };
  const sendF = (bytes) => documents(new Request(HOST + '/api/documents/file', { method: 'POST', headers: { Origin: HOST }, body: fd(bytes) }), e, both);
  await sendF(jpeg());
  down = true;
  await sendF(pdf());                                    // this one does not reach the AMS
  down = false;
  assert.equal(ams.filter((x) => x.url.endsWith('step=file')).length, 2);
  assert.ok(ams.every((x) => x.secret === 'shh'));
  await post(e, both, 'finish', { id: s.body.id, token: s.body.token });
  const files = ams.filter((x) => x.url.endsWith('step=file'));
  assert.equal(files.length, 3, 'the missed file is sent again at the finish');
  const fin = ams.filter((x) => x.url.endsWith('step=finish'));
  assert.equal(fin.length, 1);
  const task = JSON.parse(fin[0].body);
  assert.equal(task.files.length, 2);
  assert.equal(task.policy, 'TXA-1234');
  const rec = await e.DB.prepare('SELECT ams_status FROM doc_uploads WHERE id = ?').bind(s.body.id).first();
  assert.equal(rec.ams_status, 'sent');

  // A test send stays out of the AMS.
  const t = env({ AMS_DOCS_URL: 'https://ams.test/web-docs', AMS_DOCS_SECRET: 'shh', QUOTE_TEST_MODE: '1' });
  ams.length = 0;
  const st = await startUp(t, both);
  const x = new FormData(); x.append('id', st.body.id); x.append('token', st.body.token); x.append('file', new Blob([jpeg()]), 'a.jpg');
  await documents(new Request(HOST + '/api/documents/file', { method: 'POST', headers: { Origin: HOST }, body: x }), t, both);
  await post(t, both, 'finish', { id: st.body.id, token: st.body.token });
  assert.equal(ams.length, 0);

  // From the panel: a failed one is sent again.
  down = true;
  const s2 = await startUp(e, both);
  const y = new FormData(); y.append('id', s2.body.id); y.append('token', s2.body.token); y.append('file', new Blob([jpeg()]), 'b.jpg');
  await documents(new Request(HOST + '/api/documents/file', { method: 'POST', headers: { Origin: HOST }, body: y }), e, both);
  await post(e, both, 'finish', { id: s2.body.id, token: s2.body.token });
  assert.equal((await e.DB.prepare('SELECT ams_status FROM doc_uploads WHERE id = ?').bind(s2.body.id).first()).ams_status, 'failed');
  down = false;
  const p = await panel(e);
  const r = await (await p('/documents/' + s2.body.id + '/ams', { method: 'POST' }, both)).json();
  assert.equal(r.result, 'sent');
});
