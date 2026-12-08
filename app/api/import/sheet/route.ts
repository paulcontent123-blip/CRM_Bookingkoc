import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { importSheet } from '@/lib/server/repos/import';

// apply=false: chỉ xem trước. apply=true: ghi.
export const POST = route(async ({ req }) => {
  const { url, apply, update_existing } = await readBody(req, z.object({ url: z.string().trim().min(1).max(500), apply: z.boolean().default(false), update_existing: z.boolean().default(false) }));
  return ok(await importSheet(url, apply, update_existing));
}, 'admin');
