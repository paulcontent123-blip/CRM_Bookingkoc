import { ok, route, uuid } from '@/lib/server/api';
import { getKoc } from '@/lib/server/repos/koc';
import { channelStats } from '@/lib/server/youtube';

export const GET = route(async ({ params }) => {
  const k = await getKoc(uuid(params.id));
  const link = [...(k.channels || []).map((c) => c.link), k.platform_link].find((l) => l?.toLowerCase().includes('youtube.com'));
  return ok(link ? await channelStats(link) : null);
});
