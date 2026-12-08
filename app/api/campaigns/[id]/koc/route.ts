import { ok, readBody, route, uuid } from '@/lib/server/api';
import { assignKoc, listCampaignKoc, removeKoc, setStage } from '@/lib/server/repos/campaigns';
import { z } from 'zod';
import { STAGE_KEYS } from '@/lib/stages';
import { assignSchema, unassignSchema } from '@/lib/server/validation';

export const GET = route(async ({ params }) => ok(await listCampaignKoc(uuid(params.id))));

export const POST = route(async ({ req, params }) => {
  const { koc_id, cast_amount } = await readBody(req, assignSchema);
  await assignKoc(uuid(params.id), koc_id, cast_amount ?? null);
  return ok(true, 201);
});

export const DELETE = route(async ({ req, params }) => {
  const { koc_id } = await readBody(req, unassignSchema);
  await removeKoc(uuid(params.id), koc_id);
  return ok(true);
});

export const PATCH = route(async ({ req, params }) => {
  const { koc_id, status } = await readBody(req, z.object({ koc_id: z.string().uuid(), status: z.enum(STAGE_KEYS) }));
  await setStage(uuid(params.id), koc_id, status);
  return ok(true);
});
