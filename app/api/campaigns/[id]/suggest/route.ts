import { ok, route, uuid } from '@/lib/server/api';
import { suggestKoc } from '@/lib/server/repos/team';

export const GET = route(async ({ req, params }) => {
  const p = new URL(req.url).searchParams;
  const num = (k: string) => Math.max(0, Math.floor(Number(p.get(k)) || 0));
  return ok(await suggestKoc(uuid(params.id), { maxCast: num('maxCast'), minFollowers: num('minFollowers'), region: p.get('region') || '', category: p.get('category') || '' }));
});
