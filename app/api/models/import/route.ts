import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { modelSchema } from '@/lib/server/model-schema';
import { createModels } from '@/lib/server/repos/models';

export const POST = route(async ({ req }) => {
  const { rows } = await readBody(req, z.object({ rows: z.array(modelSchema).min(1).max(500) }));
  return ok({ added: (await createModels(rows)).length }, 201);
});
