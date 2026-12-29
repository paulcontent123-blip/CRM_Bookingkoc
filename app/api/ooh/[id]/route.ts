import { OOH_FIELDS } from '@/lib/ooh';
import type { PressValues } from '@/lib/press';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { deleteAd, getAd, updateAd } from '@/lib/server/repos/ooh';
import { pressSchema } from '@/lib/server/repos/press';

export const GET = route(async ({ params }) => ok(await getAd(uuid(params.id))));
export const PATCH = route(async ({ req, params }) => {
  await updateAd(uuid(params.id), await readBody(req, pressSchema(OOH_FIELDS)) as PressValues);
  return ok(true);
});
export const DELETE = route(async ({ params }) => {
  await deleteAd(uuid(params.id));
  return ok({ deleted: true });
}, 'admin');
