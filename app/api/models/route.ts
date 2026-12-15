import { ok, readBody, route } from '@/lib/server/api';
import { modelSchema } from '@/lib/server/model-schema';
import { createModels, listModels } from '@/lib/server/repos/models';

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  return ok(await listModels({ search: p.get('search') || '', status: p.get('status') || '', currency: p.get('currency') || '', page: Number(p.get('page')) || 1 }));
});

export const POST = route(async ({ req }) => ok((await createModels([await readBody(req, modelSchema)]))[0], 201));
