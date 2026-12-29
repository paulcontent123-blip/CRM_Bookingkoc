import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { signUpload } from '@/lib/server/repos/identity-files';

export const POST = route(async ({ req }) => {
  const { file_name } = await readBody(req, z.object({ file_name: z.string().trim().min(1).max(200) }));
  return ok(await signUpload(file_name));
}, 'admin');
