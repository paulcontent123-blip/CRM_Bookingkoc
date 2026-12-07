import { notImplemented, ok, readBody, requireUser, route, uuid } from '@/lib/server/api';
import { getKoc, updateKoc } from '@/lib/server/repos/koc';
import { kocUpdateSchema } from '@/lib/server/validation';

export const GET = route(async ({ params }) => ok(await getKoc(uuid(params.id))));

export const PATCH = route(async ({ req, params }) => ok(await updateKoc(uuid(params.id), await readBody(req, kocUpdateSchema))));

export async function DELETE() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  return notImplemented();
}
