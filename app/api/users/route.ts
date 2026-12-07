import { ok, readBody, route } from '@/lib/server/api';
import { createUser, listUsers } from '@/lib/server/repos/users';
import { userCreateSchema } from '@/lib/server/validation';

export const GET = route(async () => ok(await listUsers()), 'admin');
export const POST = route(async ({ req }) => ok(await createUser(await readBody(req, userCreateSchema)), 201), 'admin');
