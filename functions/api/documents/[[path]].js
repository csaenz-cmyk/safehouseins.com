// POST /api/documents/start | file | finish — documents a client sends from
// /upload. Logic: server/documents.js. waitUntil lets the copy to the AMS run
// after the client has their answer.
import { documents } from '../../../server/documents.js';

export const onRequest = ({ request, env, waitUntil }) => documents(request, env, fetch, waitUntil);
