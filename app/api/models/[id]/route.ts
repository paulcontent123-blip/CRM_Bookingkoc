import { ok, readBody, route, uuid } from '@/lib/server/api';
import { modelSchema } from '@/lib/server/model-schema';
import { deleteModel, getModel, updateModel } from '@/lib/server/repos/models';

export const GET = route(async ({ params }) => ok(await getModel(uuid(params.id))));

export const PATCH = route(async ({ req, params }) => {
  await updateModel(uuid(params.id), await readBody(req, modelSchema.partial()));
  return ok(true);
});

export const DELETE = route(async ({ params }) => {
  await deleteModel(uuid(params.id));
  return ok(true);
}, 'admin');
