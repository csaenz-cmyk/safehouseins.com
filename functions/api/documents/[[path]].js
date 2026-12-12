// POST /api/documents/start | file | finish — documents a client sends from
// /upload. Logic: server/documents.js.
import { documents } from '../../../server/documents.js';

export const onRequest = ({ request, env }) => documents(request, env);
