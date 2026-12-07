import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { reconcileCampaignCounts } from '@/lib/server/repos/koc';

// apply=false: chỉ xem trước. apply=true: ghi (có lưu giá trị cũ trong koc_count_log).
export const POST = route(async ({ req, user }) => {
  const { apply, koc_id } = await readBody(req, z.object({ apply: z.boolean().default(false), koc_id: z.string().uuid().optional() }));
  return ok(await reconcileCampaignCounts(apply, user.id, koc_id));
}, 'admin');
