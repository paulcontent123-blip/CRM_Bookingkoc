import { ok, route } from '@/lib/server/api';
import { listArticles, syncArticles } from '@/lib/server/repos/articles';

export const maxDuration = 60;

export const GET = route(async ({ req }) => {
  const id = new URL(req.url).searchParams.get('koc_id') || '';
  return ok(await listArticles(/^[0-9a-f-]{36}$/i.test(id) ? id : undefined));
});

export const POST = route(async () => ok(await syncArticles()), 'admin');
