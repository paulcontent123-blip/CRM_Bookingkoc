import { ok, route, uuid } from '@/lib/server/api';
import { getIdentities } from '@/lib/server/repos/identity';

export const GET = route(async ({ params }) => {
  const id = uuid(params.id);
  return ok((await getIdentities([id])).get(id) ?? null);
}, 'admin');
