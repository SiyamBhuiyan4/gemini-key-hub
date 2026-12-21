import { gem as handle } from '../../../lib/handlers.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;
const run = (req, ctx) => ctx.params.then((p) => handle(req, p.path));
export const GET = run, POST = run;
