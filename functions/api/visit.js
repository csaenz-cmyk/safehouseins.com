// POST /api/visit — how far a visit from one of our ads got (server/visits.js).
import { visit } from '../../server/visits.js';

export const onRequestPost = ({ request, env }) => visit(request, env);
