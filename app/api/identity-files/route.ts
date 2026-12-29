import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { listFiles, saveFile } from '@/lib/server/repos/identity-files';

export const GET = route(async ({ req }) => ok(await listFiles(uuid(new URL(req.url).searchParams.get('koc_id') || ''))), 'admin');

const schema = z.object({ koc_id: z.string().uuid(), storage_path: z.string().max(60), file_name: z.string().trim().min(1).max(200) });

export const POST = route(async ({ req, user }) => {
  await saveFile(user, await readBody(req, schema));
  return ok(true, 201);
}, 'admin');
