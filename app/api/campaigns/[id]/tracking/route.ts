import { z } from 'zod';
import { HttpError, ok, readBody, route, uuid } from '@/lib/server/api';
import { saveTracking } from '@/lib/server/repos/tracking';
import { MONEY_FIELDS } from '@/lib/tracking';

const num = z.number().int().nonnegative().max(1e13).nullable().optional();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();

export const PATCH = route(async ({ req, params, user }) => {
  const { koc_id, ...patch } = await readBody(req, z.object({
    koc_id: z.string().uuid(),
    video_url: z.string().max(1000).regex(/^https?:\/\//i).nullable().optional(),
    videos: z.number().int().min(1).max(1000).optional(), rounds: z.number().int().min(1).max(100).optional(),
    air_date: date, views: num, likes: num, comments: num,
    cast_amount: num, advance: num, paid: num, pay_due: date,
    rating: z.number().int().min(1).max(5).nullable().optional(), on_time: z.boolean().nullable().optional(), review: z.string().max(1000).nullable().optional(),
  }));
  if (user.role !== 'admin' && MONEY_FIELDS.some((f) => patch[f] !== undefined)) throw new HttpError(403, 'Chỉ admin được sửa thông tin tiền.');
  await saveTracking(uuid(params.id), koc_id, patch);
  return ok(true);
});
