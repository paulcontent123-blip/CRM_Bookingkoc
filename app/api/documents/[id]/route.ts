import { ok, route, uuid } from '@/lib/server/api';
import { deleteDocument } from '@/lib/server/repos/documents';

export const DELETE = route(async ({ params }) => {
  await deleteDocument(uuid(params.id));
  return ok({ deleted: true });
}, 'admin');
