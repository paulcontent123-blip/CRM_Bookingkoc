import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { ignoreGroup } from '@/lib/server/repos/koc-duplicates';

export const POST = route(async ({ req, user }) => {
  const { link } = await readBody(req, z.object({ link: z.string().min(1).max(500) }));
  await ignoreGroup(link, user.id);
  return ok({ ignored: true });
}, 'admin');
