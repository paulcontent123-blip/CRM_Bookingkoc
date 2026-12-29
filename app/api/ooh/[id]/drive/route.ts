import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { importFromDrive } from '@/lib/server/repos/ooh';

export const maxDuration = 60;

export const POST = route(async ({ req, params }) => {
  const { url } = await readBody(req, z.object({ url: z.string().trim().max(1000) }));
  return ok(await importFromDrive(uuid(params.id), url), 201);
});
