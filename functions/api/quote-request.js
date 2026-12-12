// POST /api/quote-request — the quote form's submit. GET returns the public
// settings the form needs (the Turnstile site key). Logic: server/quote-request.js.
import { submit, config } from '../../server/quote-request.js';

// waitUntil stays bound to its context: the AMS copy runs after the answer.
export const onRequestPost = (ctx) => submit(ctx.request, ctx.env, fetch, (p) => ctx.waitUntil(p));
export const onRequestGet = ({ env }) => config(env);
