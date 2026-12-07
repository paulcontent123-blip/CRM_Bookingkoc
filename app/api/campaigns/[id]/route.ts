import { notImplemented, ok, readBody, requireUser, route, uuid } from '@/lib/server/api';
import { getCampaign, updateCampaign } from '@/lib/server/repos/campaigns';
import { campaignUpdateSchema } from '@/lib/server/validation';

export const GET = route(async ({ params }) => ok(await getCampaign(uuid(params.id))));

export const PATCH = route(async ({ req, params }) => ok(await updateCampaign(uuid(params.id), await readBody(req, campaignUpdateSchema))));

export async function DELETE() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  return notImplemented();
}
