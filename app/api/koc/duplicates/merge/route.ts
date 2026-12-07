import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { mergeKoc } from '@/lib/server/repos/koc-duplicates';

const schema = z.object({ keep_id: z.string().uuid(), remove_ids: z.array(z.string().uuid()).min(1).max(10) });

export const POST = route(async ({ req, user }) => {
  const { keep_id, remove_ids } = await readBody(req, schema);
  if (remove_ids.includes(keep_id)) return ok({ merged: 0 });
  return ok(await mergeKoc(keep_id, remove_ids, user.id));
}, 'admin');
