import { fail, ok, publicRoute } from '@/lib/server/api';
import { checkAllSheets } from '@/lib/server/repos/saved-sheets';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Vercel Cron gọi kèm "Authorization: Bearer <CRON_SECRET>".
export const GET = publicRoute(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return fail('Chưa cấu hình CRON_SECRET.', 503);
  if (req.headers.get('authorization') !== `Bearer ${secret}`) return fail('Không đủ quyền.', 401);
  return ok(await checkAllSheets());
});
