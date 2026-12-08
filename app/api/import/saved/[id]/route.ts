import { ok, route, uuid } from '@/lib/server/api';
import { removeSheet } from '@/lib/server/repos/saved-sheets';

export const DELETE = route(async ({ params }) => {
  await removeSheet(uuid(params.id));
  return ok(true);
}, 'admin');
