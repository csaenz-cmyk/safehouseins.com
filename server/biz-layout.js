// The business questionnaire's answers, laid out for a reader who did not see
// the form: one section per screen, in the order they were asked, each answer
// under the question's English words. The AMS shows it as it comes
// (amsQuoteBody → `layout`), so the labels and the order live in one place —
// tools/bizquote_data.py, through server/biz-schema.js — and never drift.
//
// Shape (version 1):
//   { v: 1, bizVersion, coverages: [names],
//     sections: [{ title, rows: [[label, value]],
//                  lists: [{ title, items: [[[label, value]]] }] }],
//     other: [[label, value]] }   // answers the schema does not know (older form)
// Values are strings, as typed or as the English option chosen; money with $
// and thousands separators. Nothing is added that the visitor did not answer.
import { BIZ } from './biz-schema.js';

const MAX = 1500;
const str = (v) => (v == null ? '' : String(v)).slice(0, MAX);
const show = (q, v) => (q.kind === 'money' && /^\d+$/.test(String(v)) ? '$' + Number(v).toLocaleString('en-US')
  : q.kind === 'pct' && /^\d+(\.\d+)?$/.test(String(v)) ? v + '%' : str(v));
const flat = (v) => v == null || typeof v !== 'object';

// The questions the visitor left for later, with their words, by screen:
// [[screen, [labels]]]. The form sends their ids (form.missingAnswers,
// "yearStarted;commercialVehicles#1.make"); an id nobody knows is skipped.
export function bizMissing(form) {
  const ids = String((form && form.missingAnswers) || '').split(';').map((x) => x.trim()).filter(Boolean).slice(0, 1000);
  const out = [];
  for (const p of BIZ.pages) {
    const labels = [];
    for (const id of ids) {
      const m = /^(\w+)(?:#(\d+)(?:\.(\w+))?)?$/.exec(id);
      const q = m && p.qs.find((x) => x.id === m[1]);
      if (!q) continue;
      const item = m[3] && (q.items || []).find((x) => x.id === m[3]);
      labels.push(item ? q.label + ' ' + m[2] + ' — ' + item.label : q.label);
    }
    if (labels.length) out.push([p.h, labels]);
  }
  return out;
}

export function bizLayout(form) {
  if (!form || typeof form !== 'object' || !form.bizVersion) return null;
  const sections = [];
  const missing = bizMissing(form);
  if (missing.length) sections.push({ title: 'Still to ask the customer', rows: missing.map(([h, l]) => [h, str(l.join('; '))]), lists: [] });
  const known = new Set();
  for (const p of BIZ.pages) {
    if (!p.section) continue;
    const sec = form[p.section] && typeof form[p.section] === 'object' ? form[p.section] : {};
    const rows = [], lists = [];
    for (const q of p.qs) {
      if (q.kind === 'list') {
        known.add(q.id);
        const items = (Array.isArray(form[q.id]) ? form[q.id] : []).filter((it) => it && typeof it === 'object')
          .map((it) => [
            ...q.items.filter((x) => flat(it[x.id]) && it[x.id] !== '' && it[x.id] != null).map((x) => [x.label, show(x, it[x.id])]),
            ...Object.keys(it).filter((k) => !q.items.some((x) => x.id === k) && flat(it[k])).map((k) => [k, str(it[k])]),
          ]).filter((r) => r.length);
        if (items.length) lists.push({ title: q.label, items });
        continue;
      }
      known.add(p.section + '.' + q.id);
      const v = sec[q.id];
      if (v !== undefined && v !== '' && flat(v)) rows.push([q.label, show(q, v)]);
    }
    if (rows.length || lists.length) sections.push({ title: p.h, rows, lists });
  }
  const other = [];
  for (const s of BIZ.sections) {
    const sec = form[s];
    if (!sec || typeof sec !== 'object') continue;
    for (const [k, v] of Object.entries(sec)) if (!known.has(s + '.' + k) && flat(v)) other.push([s + ' · ' + k, str(v)]);
  }
  return {
    v: 1, bizVersion: str(form.bizVersion),
    coverages: Array.isArray(form.coveragesRequested) ? form.coveragesRequested.map(str) : [],
    sections, other,
  };
}
