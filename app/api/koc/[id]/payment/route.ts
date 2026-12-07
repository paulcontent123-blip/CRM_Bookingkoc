import { ok, readBody, route, uuid } from '@/lib/server/api';
import { updateKoc } from '@/lib/server/repos/koc';
import { paymentSchema } from '@/lib/server/validation';

export const PATCH = route(async ({ req, params }) => {
  const p = await readBody(req, paymentSchema);
  const bank_info = [p.bank_account, p.bank_holder, p.bank_branch].filter(Boolean).join(' – ');
  return ok(await updateKoc(uuid(params.id), { ...p, bank_info }));
});
