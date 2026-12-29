import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { signUpload } from '@/lib/server/repos/ooh';

export const POST = route(async ({ req }) => ok(await signUpload((await readBody(req, z.object({ mime: z.string().max(50) }))).mime)));
