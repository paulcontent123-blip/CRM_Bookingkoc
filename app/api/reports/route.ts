import { ok, route } from '@/lib/server/api';
import { report } from '@/lib/server/repos/reports';

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  return ok(await report({ from: p.get('from') || '', to: p.get('to') || '', brand: p.get('brand') || '' }));
}, 'admin');
