import { OUTLET_FIELDS, type PressValues } from '@/lib/press';
import { ok, readBody, route } from '@/lib/server/api';
import { create, listPress, pressSchema } from '@/lib/server/repos/press';

export const GET = route(async () => ok(await listPress()));
export const POST = route(async ({ req }) => ok(await create('press_outlets', await readBody(req, pressSchema(OUTLET_FIELDS)) as PressValues), 201));
