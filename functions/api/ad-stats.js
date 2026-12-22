// GET /api/ad-stats — the counts, for the AMS only (server/visits.js).
import { adStats } from '../../server/visits.js';

export const onRequestGet = ({ request, env }) => adStats(request, env);
