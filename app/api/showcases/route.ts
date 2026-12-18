import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { createShowcase, listShowcases } from '@/lib/server/repos/showcases';

export const GET = route(async () => ok(await listShowcases()), 'admin');

export const POST = route(async ({ req }) => {
  const { campaign_id } = await readBody(req, z.object({ campaign_id: z.string().uuid() }));
  return ok(await createShowcase(campaign_id), 201);
}, 'admin');
