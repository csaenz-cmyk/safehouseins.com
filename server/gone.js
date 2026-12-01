// Answers 404, uncached, for a page that must not be served.
//
// The hired-and-non-owned-auto article was public on this Staging version
// for a while, then went back to draft. Its pages were deleted, but
// Cloudflare's edge kept a copy of each with a 7-day s-maxage and went on
// answering 200 from it. A Function on exactly those two paths runs instead
// of the static lookup, so the address answers 404 now instead of when the
// cached copy expires. Remove this, and its _routes.json entries, if the
// article is ever published.
export async function gone(request, env, lang) {
  const page = await env.ASSETS.fetch(new URL(lang === 'es' ? '/es/404.html' : '/404.html', request.url));
  return new Response(page.ok ? page.body : 'Not found', {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
