// A phone number an agent can call: ten digits, or a number in Mexico with its
// 52 — half of El Paso has family, work or a phone on the other side. The page
// applies the same rule (phoneOk() in quote.html and tools/genrequest.py), so
// nobody is told "something is incomplete" about a number the page let through.
export function phoneDigits(p) {
  let d = String(p || '').replace(/(?:ext|x|#).*$/i, '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (/^521\d{10}$/.test(d)) d = '52' + d.slice(3);      // the old mobile prefix
  return d;
}
export const phoneOk = (d) => /^(\d{10}|52\d{10})$/.test(d);
export const inMexico = (d) => /^52\d{10}$/.test(String(d || ''));
export const phoneText = (d) => String(d || '').replace(/^(52)?(\d{3})(\d{3})(\d{4})$/, (m, mx, a, b, c) => (mx ? '+52 ' : '') + a + '-' + b + '-' + c);
