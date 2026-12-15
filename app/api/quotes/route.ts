import { z } from 'zod';
import { ok, readBody, route } from '@/lib/server/api';
import { listQuotes, saveQuote } from '@/lib/server/repos/quotes';

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  return ok(await listQuotes({ status: p.get('status') || '', search: p.get('search') || '', page: Number(p.get('page')) || 1 }));
});

export const PATCH = route(async ({ req }) => {
  const { id, ...patch } = await readBody(req, z.object({
    id: z.string().uuid(),
    quote_status: z.enum(['contacted', 'declined']).nullable().optional(),
    quote_note: z.string().max(500).nullable().optional(),
    owner_id: z.string().uuid().nullable().optional(),
    cast_tt: z.number().int().positive().max(1e12).optional(),
  }));
  await saveQuote(id, patch);
  return ok(true);
});
