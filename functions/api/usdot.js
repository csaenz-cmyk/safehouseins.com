// GET /api/usdot?n= — a company's public FMCSA registration (server/usdot.js).
import { usdot } from '../../server/usdot.js';

export const onRequestGet = ({ request, env }) => usdot(request, env);
