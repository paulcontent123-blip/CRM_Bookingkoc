import { ok, readBody, route } from '@/lib/server/api';
import { importKoc } from '@/lib/server/repos/koc';
import { importSchema } from '@/lib/server/validation';

export const POST = route(async ({ req }) => {
  const { source, rows } = await readBody(req, importSchema);
  return ok({ added: await importKoc(source, rows) });
}, 'admin');
