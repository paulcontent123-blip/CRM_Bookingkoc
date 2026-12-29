import { z } from 'zod';
import { STAGE_KEYS } from '@/lib/stages';
import { ok, readBody, route } from '@/lib/server/api';
import { importCampaign } from '@/lib/server/repos/import-campaign';

export const maxDuration = 60;

const schema = z.object({
  url: z.string().trim().min(1).max(500),
  name: z.string().trim().min(1).max(200),
  brand: z.string().trim().max(200).optional(),
  stage: z.enum(STAGE_KEYS).default('agreed'),
  apply: z.boolean().default(false),
});

// apply=false: chỉ xem trước. apply=true: ghi.
export const POST = route(async ({ req }) => {
  const { apply, ...v } = await readBody(req, schema);
  return ok(await importCampaign(v, apply));
}, 'admin');
