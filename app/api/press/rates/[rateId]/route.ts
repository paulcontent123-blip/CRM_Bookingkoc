import { RATE_FIELDS, type PressValues } from '@/lib/press';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { pressSchema, remove, update } from '@/lib/server/repos/press';

export const PATCH = route(async ({ req, params }) => {
  await update('press_rates', uuid(params.rateId), await readBody(req, pressSchema(RATE_FIELDS)) as PressValues);
  return ok(true);
});
export const DELETE = route(async ({ params }) => {
  await remove('press_rates', uuid(params.rateId));
  return ok({ deleted: true });
}, 'admin');
