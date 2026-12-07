import { ok, readBody, route } from '@/lib/server/api';
import { signUpload } from '@/lib/server/repos/documents';
import { docSignSchema } from '@/lib/server/validation';

export const POST = route(async ({ req, user }) => ok(await signUpload(user, await readBody(req, docSignSchema))));
