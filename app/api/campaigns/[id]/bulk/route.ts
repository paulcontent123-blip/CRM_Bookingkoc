import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { bulkAssign } from '@/lib/server/repos/reports';

export const POST = route(async ({ req, params }) => {
  const { rows } = await readBody(req, z.object({ rows: z.array(z.object({ key: z.string().trim().min(1).max(500), cast: z.number().int().nonnegative().max(1e12).nullable() })).min(1).max(200) }));
  return ok(await bulkAssign(uuid(params.id), rows));
});
