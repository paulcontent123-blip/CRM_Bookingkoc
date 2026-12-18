import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError, type ZodType, type ZodTypeDef } from 'zod';
import type { Role, SessionUser } from '@/types/auth';
import { inMarket, marketOf } from './market';
import { prepareLog } from './activity';
import { getSessionUser } from './auth';

export const ok = <T>(data: T, status = 200) => NextResponse.json({ data }, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Dùng cho route còn là khung: trả về user, hoặc response lỗi 401/403. */
export async function requireUser(role?: Role) {
  const user = await getSessionUser();
  if (!user) return { error: fail('Chưa đăng nhập.', 401) };
  if (role && user.role !== role) return { error: fail('Không đủ quyền.', 403) };
  return { user };
}

type Ctx = { params: Promise<Record<string, string>> };

function toError(e: unknown) {
  if (e instanceof HttpError) return fail(e.message, e.status);
  if (e instanceof ZodError) return fail('Dữ liệu không hợp lệ: ' + e.issues.map((i) => i.path.join('.')).join(', '), 400);
  if (e instanceof SyntaxError) return fail('JSON không hợp lệ.', 400);
  if (e instanceof Error && /invalid schema|schema must be one of/i.test(e.message)) return fail('Chưa bật dữ liệu Global: vào Supabase → Project Settings → Data API, thêm "global" vào Exposed schemas rồi lưu.', 503);
  console.error(e);
  return fail('Lỗi máy chủ.', 500);
}

export function publicRoute(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try { return await fn(req); } catch (e) { return toError(e); }
  };
}

/** Bọc route cần đăng nhập, kèm kiểm tra quyền và xử lý lỗi. */
export function route(fn: (args: { req: Request; params: Record<string, string>; user: SessionUser }) => Promise<Response>, role?: Role) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const auth = await requireUser(role);
      if (auth.error) return auth.error;
      return await inMarket(marketOf(req), async () => {
        const log = req.method === 'GET' ? null : await prepareLog(req, auth.user);
        const res = await fn({ req, params: await ctx.params, user: auth.user });
        await log?.(res);
        return res;
      });
    } catch (e) {
      return toError(e);
    }
  };
}

export async function readBody<T>(req: Request, schema: ZodType<T, ZodTypeDef, unknown>): Promise<T> {
  // Chỉ nhận JSON: form từ trang khác không gửi được loại này nếu không qua CORS.
  if (!req.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Yêu cầu phải là JSON.');
  return schema.parse(await req.json());
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuid(value: string) {
  if (!UUID.test(value)) throw new HttpError(404, 'Không tìm thấy.');
  return value;
}
