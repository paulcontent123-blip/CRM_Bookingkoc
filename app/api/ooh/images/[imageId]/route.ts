import { NextResponse } from 'next/server';
import { ok, route, uuid } from '@/lib/server/api';
import { deleteImage, imageUrl } from '@/lib/server/repos/ooh';

/** Chuyển tới link tạm của kho ảnh (không trả file qua máy chủ để khỏi vướng giới hạn dung lượng). */
export const GET = route(async ({ req, params }) => {
  const res = NextResponse.redirect(await imageUrl(uuid(params.imageId), new URL(req.url).searchParams.has('download')), 302);
  res.headers.set('cache-control', 'private, max-age=60');
  return res;
});
export const DELETE = route(async ({ params }) => {
  await deleteImage(uuid(params.imageId));
  return ok({ deleted: true });
}, 'admin');
