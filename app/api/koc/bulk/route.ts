import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { bulkAssign, bulkSet } from '@/lib/server/repos/bulk';

const ids = z.array(z.string().uuid()).min(1).max(500);
const schema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('set'), ids, field: z.enum(['region', 'category', 'status']), value: z.string().min(1).max(100) }),
  z.object({ type: z.literal('campaign'), ids, campaign_id: z.string().uuid() }),
]);

export const POST = route(async ({ req }) => {
  const b = await readBody(req, schema);
  if (b.type === 'campaign') return ok(await bulkAssign(b.ids, b.campaign_id));
  if (b.field === 'status') z.enum(['active', 'pending', 'data_only', 'blacklisted']).parse(b.value);
  return ok(await bulkSet(b.ids, b.field, b.value));
});
