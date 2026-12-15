import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { listJobKoc, removeJobKoc, setJobKoc } from '@/lib/server/repos/jobs';

const koc_id = z.string().uuid();

export const GET = route(async ({ params }) => ok(await listJobKoc(uuid(params.id))));

export const POST = route(async ({ req, params }) => {
  const b = await readBody(req, z.object({ koc_id, status: z.enum(['invited', 'accepted', 'declined', 'done']) }));
  await setJobKoc(uuid(params.id), b.koc_id, b.status);
  return ok(true);
});

export const DELETE = route(async ({ req, params }) => {
  await removeJobKoc(uuid(params.id), (await readBody(req, z.object({ koc_id }))).koc_id);
  return ok(true);
});
