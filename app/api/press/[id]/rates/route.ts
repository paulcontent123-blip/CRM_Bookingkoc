import { RATE_FIELDS, type PressValues } from '@/lib/press';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { create, pressSchema } from '@/lib/server/repos/press';

export const POST = route(async ({ req, params }) => {
  const values = await readBody(req, pressSchema(RATE_FIELDS)) as PressValues;
  return ok(await create('press_rates', { ...values, outlet_id: uuid(params.id) }), 201);
});
