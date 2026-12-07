import { ok, readBody, route, uuid } from '@/lib/server/api';
import { updateUser } from '@/lib/server/repos/users';
import { userUpdateSchema } from '@/lib/server/validation';

// Không xóa tài khoản: khóa (active=false) để giữ lại lịch sử.
export const PATCH = route(async ({ req, params, user }) => ok(await updateUser(uuid(params.id), user.id, await readBody(req, userUpdateSchema))), 'admin');
