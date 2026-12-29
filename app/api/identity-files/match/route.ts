import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { matchFiles } from '@/lib/server/repos/identity-files';

export const POST = route(async ({ req }) => {
  const { files } = await readBody(req, z.object({ files: z.array(z.string().max(200)).min(1).max(500) }));
  return ok(await matchFiles(files));
}, 'admin');
