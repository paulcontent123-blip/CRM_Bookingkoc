import { ok, readBody, route } from '@/lib/server/api';
import { createDocument, listDocuments } from '@/lib/server/repos/documents';
import { docCreateSchema } from '@/lib/server/validation';

export const GET = route(async ({ req }) => {
  const p = new URL(req.url).searchParams;
  const id = (k: string) => (/^[0-9a-f-]{36}$/i.test(p.get(k) || '') ? p.get(k)! : undefined);
  const kind = ['contract', 'bbnt', 'template'].includes(p.get('kind') || '') ? p.get('kind')! : undefined;
  return ok(await listDocuments({ kind, kocId: id('koc_id'), campaignId: id('campaign_id'), search: (p.get('search') || '').slice(0, 100) }));
});

export const POST = route(async ({ req, user }) => ok(await createDocument(user, await readBody(req, docCreateSchema)), 201));
