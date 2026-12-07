import { ok, readBody, route, uuid } from '@/lib/server/api';
import { getCampaign, updateCampaign, deleteCampaign } from '@/lib/server/repos/campaigns';
import { campaignUpdateSchema } from '@/lib/server/validation';

export const GET = route(async ({ params }) => ok(await getCampaign(uuid(params.id))));

export const PATCH = route(async ({ req, params }) => ok(await updateCampaign(uuid(params.id), await readBody(req, campaignUpdateSchema))));

export const DELETE = route(async ({ params }) => {
  await deleteCampaign(uuid(params.id));
  return ok({ deleted: true });
}, 'admin');
