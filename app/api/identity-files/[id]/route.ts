import { ok, route, uuid } from '@/lib/server/api';
import { deleteFile, fileUrl } from '@/lib/server/repos/identity-files';

export const GET = route(async ({ params }) => ok(await fileUrl(uuid(params.id))), 'admin');

export const DELETE = route(async ({ params }) => {
  await deleteFile(uuid(params.id));
  return ok({ deleted: true });
}, 'admin');
