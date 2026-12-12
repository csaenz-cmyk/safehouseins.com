// POST /api/feedback — the customer feedback page (/review). Logic: server/feedback.js.
import { feedback } from '../../server/feedback.js';

export const onRequestPost = ({ request, env }) => feedback(request, env);
