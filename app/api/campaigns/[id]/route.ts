import { HttpError, ok, readBody, route, uuid } from '@/lib/server/api';
import { getCampaign, updateCampaign, deleteCampaign } from '@/lib/server/repos/campaigns';
import { campaignUpdateSchema } from '@/lib/server/validation';

export const GET = route(async ({ params }) => ok(await getCampaign(uuid(params.id))));

export const PATCH = route(async ({ req, params, user }) => {
  const patch = await readBody(req, campaignUpdateSchema);
  // Đổi cờ này làm thay đổi số campaign của KOC.
  if (patch.is_list !== undefined && user.role !== 'admin') throw new HttpError(403, 'Chỉ admin được đánh dấu campaign là list.');
  return ok(await updateCampaign(uuid(params.id), patch));
});

export const DELETE = route(async ({ params }) => {
  await deleteCampaign(uuid(params.id));
  return ok({ deleted: true });
}, 'admin');
