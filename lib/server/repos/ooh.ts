import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Design, OohAd } from '@/lib/ooh';
import type { PressValues } from '@/lib/press';
import { HttpError } from '../api';
import { accessToken, hasServiceAccount } from '../google-sheets';
import { getSupabase } from '../supabase';

const BUCKET = 'ads';
const MAX = 10 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const storage = () => getSupabase().storage.from(BUCKET);
const ads = () => getSupabase().from('ooh_ads');
const images = () => getSupabase().from('ooh_images');
const check = (error: { message: string; code?: string } | null) => {
  if (error?.code === '42P01' || error?.code === 'PGRST205') throw new HttpError(503, 'Database chưa có bảng OOH. Chạy "npm run db:migrate" rồi thử lại.');
  if (error?.code === '23503') throw new HttpError(404, 'Không tìm thấy trang quảng cáo.');
  if (error) throw new Error(error.message);
};

export async function listAds() {
  const { data, error } = await ads().select('*,images:ooh_images(id,name,design,created_at)').order('name').limit(1000);
  check(error);
  const rows = data as unknown as (OohAd & { images: { created_at: string }[] })[];
  for (const a of rows) a.images.sort((x, y) => y.created_at.localeCompare(x.created_at));
  return rows as OohAd[];
}

export async function getAd(id: string) {
  const { data, error } = await ads().select('*,images:ooh_images(id,name,design,created_at)').eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy trang quảng cáo.');
  const ad = data as unknown as OohAd & { images: { created_at: string }[] };
  ad.images.sort((x, y) => y.created_at.localeCompare(x.created_at));
  return ad as OohAd;
}

export async function createAd(values: PressValues) {
  const { data, error } = await ads().insert(values).select('id').single();
  check(error);
  return data!;
}

export async function updateAd(id: string, values: PressValues) {
  const { data, error } = await ads().update(values).eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy trang quảng cáo.');
}

export async function deleteAd(id: string) {
  const files = await images().select('storage_path').eq('ad_id', id);
  check(files.error);
  if (files.data!.length) check((await storage().remove(files.data!.map((f) => f.storage_path))).error);
  const { data, error } = await ads().delete().eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy trang quảng cáo.');
}

export async function signUpload(mime: string) {
  if (!EXT[mime]) throw new HttpError(400, 'Chỉ nhận ảnh JPG, PNG, WEBP, GIF.');
  const path = `${randomUUID()}.${EXT[mime]}`;
  const { data, error } = await storage().createSignedUploadUrl(path);
  check(error);
  return { path, signedUrl: data!.signedUrl };
}

export async function saveImage(adId: string, v: { storage_path: string; name: string; design?: Design | null }) {
  const { data: found } = await storage().exists(v.storage_path).catch(() => ({ data: false }));
  if (!found) throw new HttpError(400, 'Ảnh chưa được tải lên.');
  const { data, error } = await images().insert({ ...v, ad_id: adId }).select('id').single();
  if (error?.code === '23505') throw new HttpError(409, 'Ảnh này đã được lưu.');
  check(error);
  return data!;
}

/** Nhận dạng ảnh theo mấy byte đầu, không tin kiểu file máy chủ khác trả về. */
export function sniff(b: Uint8Array) {
  const at = (i: number, s: string) => [...s].every((c, n) => b[i + n] === c.charCodeAt(0));
  if (b[0] === 0x89 && at(1, 'PNG')) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  if (at(0, 'GIF8')) return 'image/gif';
  return null;
}

/** Chỉ gọi Google với ID tách từ link, không tải địa chỉ người dùng nhập. */
export const driveId = (url: string) => url.match(/^https:\/\/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([A-Za-z0-9_-]{15,})/)?.[1];

async function download(id: string) {
  const get = (url: string, headers?: Record<string, string>) => fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(25000) })
    .catch(() => { throw new HttpError(502, 'Không tải được từ Google Drive, hãy thử lại.'); });
  // Thử tài khoản dịch vụ (file để "Hạn chế"), không được thì thử như file công khai.
  if (hasServiceAccount()) {
    const token = await accessToken('https://www.googleapis.com/auth/drive.readonly').catch(() => null);
    if (token) {
      const res = await get(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, { authorization: `Bearer ${token}` });
      if (res.ok) return res;
    }
  }
  return get(`https://drive.google.com/uc?export=download&id=${id}`);
}

export async function importFromDrive(adId: string, url: string) {
  const id = driveId(url);
  if (!id) throw new HttpError(400, 'Dán link một file ảnh trên Drive (https://drive.google.com/file/d/...), không phải link thư mục.');
  const res = await download(id);
  if (!res.ok) throw new HttpError(400, 'Không mở được file. Hãy đặt quyền "Bất kỳ ai có đường liên kết" hoặc chia sẻ cho tài khoản dịch vụ.');
  if (Number(res.headers.get('content-length')) > MAX) throw new HttpError(400, 'Ảnh tối đa 10 MB.');
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX) throw new HttpError(400, 'Ảnh tối đa 10 MB.');
  const mime = sniff(bytes);
  if (!mime) throw new HttpError(400, 'Link này không trả về ảnh JPG, PNG, WEBP hay GIF (có thể file đang bị hạn chế quyền).');
  const path = `${randomUUID()}.${EXT[mime]}`;
  check((await storage().upload(path, bytes, { contentType: mime })).error);
  const name = decodeURIComponent(res.headers.get('content-disposition')?.match(/filename\*=UTF-8''([^;]+)/i)?.[1] || '') || `Ảnh Drive.${EXT[mime]}`;
  return saveImage(adId, { storage_path: path, name: name.slice(0, 200) });
}

async function one(id: string) {
  const { data, error } = await images().select('storage_path,name').eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy ảnh.');
  return data;
}

export async function imageUrl(id: string, download: boolean) {
  const f = await one(id);
  const { data, error } = await storage().createSignedUrl(f.storage_path, 300, download ? { download: f.name } : undefined);
  check(error);
  return data!.signedUrl;
}

export async function deleteImage(id: string) {
  const f = await one(id);
  check((await storage().remove([f.storage_path])).error);
  check((await images().delete().eq('id', id)).error);
}
