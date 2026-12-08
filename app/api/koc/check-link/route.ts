import { ok, route } from '@/lib/server/api';
import { findByLink } from '@/lib/server/repos/bulk';

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  return ok(await findByLink((p.get('link') || '').slice(0, 500), p.get('exclude') || undefined));
});
