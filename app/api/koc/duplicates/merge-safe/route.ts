import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { mergeSafe } from '@/lib/server/repos/koc-duplicates';

export const POST = route(async ({ req, user }) => {
  const { apply } = await readBody(req, z.object({ apply: z.boolean().default(false) }));
  return ok(await mergeSafe(apply, user.id));
}, 'admin');
