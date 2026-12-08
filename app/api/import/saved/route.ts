import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { listSheets, saveSheet } from '@/lib/server/repos/saved-sheets';

export const GET = route(async () => ok(await listSheets()), 'admin');
export const POST = route(async ({ req }) => {
  const { url, label } = await readBody(req, z.object({ url: z.string().trim().startsWith('https://docs.google.com/spreadsheets/d/').max(500), label: z.string().trim().min(1).max(100) }));
  await saveSheet(url, label);
  return ok(true, 201);
}, 'admin');
