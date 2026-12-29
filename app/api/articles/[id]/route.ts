import { ok, route, uuid } from '@/lib/server/api';
import { getArticle } from '@/lib/server/repos/articles';

export const GET = route(async ({ params }) => ok(await getArticle(uuid(params.id))));
