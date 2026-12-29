import { ok, readBody, route } from '@/lib/server/api';
import { createKoc, listKoc } from '@/lib/server/repos/koc';
import { kocCreateSchema } from '@/lib/server/validation';

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  return ok(await listKoc({
    search: p.get('search') || '',
    platform: p.get('platform') || '',
    status: p.get('status') || '',
    type: p.get('type') || '',
    category: p.get('category') || '', fee: p.get('fee') || '', kind: p.get('kind') || '', worked: p.get('worked') || '', missing: p.get('missing') || '',
    page: Number(p.get('page')) || 1,
  }));
});

export const POST = route(async ({ req }) => {
  const data = await readBody(req, kocCreateSchema);
  return ok(await createKoc({ koc_type: 'influencer', status: 'active', ...data }), 201);
});
