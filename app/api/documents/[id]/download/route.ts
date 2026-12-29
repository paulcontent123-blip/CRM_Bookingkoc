import { ok, route, uuid } from '@/lib/server/api';
import { downloadUrl } from '@/lib/server/repos/documents';

export const GET = route(async ({ params, user }) => ok(await downloadUrl(user, uuid(params.id))));
