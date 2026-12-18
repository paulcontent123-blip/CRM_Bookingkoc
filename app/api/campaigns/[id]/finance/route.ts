import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { getFinance, saveFinance } from '@/lib/server/repos/reports';

const money = z.number().int().nonnegative().max(1e13);

export const GET = route(async ({ params }) => ok(await getFinance(uuid(params.id))), 'admin');

export const PATCH = route(async ({ req, params }) => {
  const body = await readBody(req, z.object({ revenue: money.nullable(), expenses: z.array(z.object({ label: z.string().trim().min(1).max(200), amount: money })).max(100) }));
  await saveFinance(uuid(params.id), body);
  return ok(true);
}, 'admin');
