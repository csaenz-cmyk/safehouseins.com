import { documents } from '../../../server/documents.js';

// waitUntil stays bound to its context: the AMS copy runs after the answer.
export const onRequest = (ctx) => documents(ctx.request, ctx.env, fetch, (p) => ctx.waitUntil(p));
