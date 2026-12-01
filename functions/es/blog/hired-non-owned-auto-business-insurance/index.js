// The draft HNOA article: 404, uncached. See server/gone.js.
import { gone } from '../../../../server/gone.js';

export const onRequest = ({ request, env }) => gone(request, env, 'es');
