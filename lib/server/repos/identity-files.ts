import 'server-only';
import { randomUUID } from 'node:crypto';
import type { SessionUser } from '@/types/auth';
import { buildMatcher, type MatchKoc } from '@/lib/identity-match';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const BUCKET = 'identity';
export const IMAGE_MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf' };
const table = () => getSupabase().from('koc_identity_files');
const storage = () => getSupabase().storage.from(BUCKET);
const check = (error: { message: string; code?: string } | null) => {
  if (error?.code === '42P01' || error?.code === 'PGRST205') throw new HttpError(503, 'Database chưa có bảng ảnh CCCD. Chạy "npm run db:migrate" rồi thử lại.');
  if (error) throw new Error(error.message);
};

async function all<T>(from: string, columns: string, order: string) {
  const rows: T[] = [];
  for (let at = 0; ; at += 1000) {
    const { data, error } = await getSupabase().from(from).select(columns).order(order).range(at, at + 999);
    check(error);
    rows.push(...(data as T[]));
    if (data!.length < 1000) return rows;
  }
}

/** Chỉ nhận tên file để ghép; ảnh được tải thẳng lên kho sau khi người dùng xác nhận. */
export async function matchFiles(files: string[]) {
  const [kocs, ids] = await Promise.all([
    all<{ id: string; name: string; phone: string | null; platform_link: string | null; channels: { link?: string }[] | null }>(TABLES.koc, 'id,name,phone,platform_link,channels', 'id'),
    all<{ koc_id: string; legal_name: string | null; id_number: string | null }>('koc_identity', 'koc_id,legal_name,id_number', 'koc_id'),
  ]);
  const identity = new Map(ids.map((i) => [i.koc_id, i]));
  const list: MatchKoc[] = kocs.map((k) => ({
    id: k.id, name: k.name, phone: k.phone, links: [k.platform_link, ...(k.channels || []).map((c) => c.link)],
    legalName: identity.get(k.id)?.legal_name, idNumber: identity.get(k.id)?.id_number,
  }));
  const byId = new Map(list.map((k) => [k.id, k]));
  const match = buildMatcher(list);
  return files.map((file) => ({
    file,
    found: match(file).slice(0, 5).map((id) => ({ id, name: byId.get(id)!.name, link: byId.get(id)!.links[0] ?? null })),
  }));
}

const extOf = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (!IMAGE_MIME[ext]) throw new HttpError(400, 'Chỉ nhận JPG, PNG, HEIC, PDF.');
  return ext;
};

export async function signUpload(fileName: string) {
  const path = `${randomUUID()}.${extOf(fileName)}`; // tên gốc có thể chứa CCCD, không đưa vào đường dẫn
  const { data, error } = await storage().createSignedUploadUrl(path);
  check(error);
  return { path, signedUrl: data!.signedUrl };
}

/** Tải lại file cùng tên cho cùng KOC thì thay bản cũ. */
export async function saveFile(user: SessionUser, v: { koc_id: string; storage_path: string; file_name: string }) {
  if (!new RegExp(`^[0-9a-f-]{36}\\.${extOf(v.file_name)}$`).test(v.storage_path)) throw new HttpError(400, 'Đường dẫn file không hợp lệ.');
  const { data: found } = await storage().exists(v.storage_path).catch(() => ({ data: false }));
  if (!found) throw new HttpError(400, 'File chưa được tải lên.');
  const old = await table().select('id,storage_path').eq('koc_id', v.koc_id).eq('file_name', v.file_name);
  check(old.error);
  const { error } = await table().insert({ ...v, uploaded_by: user.id });
  if (error?.code === '23503') throw new HttpError(404, 'Không tìm thấy KOC.');
  check(error);
  if (old.data!.length) await remove(old.data!);
}

async function remove(rows: { id: string; storage_path: string }[]) {
  check((await storage().remove(rows.map((r) => r.storage_path))).error);
  check((await table().delete().in('id', rows.map((r) => r.id))).error);
}

export async function listFiles(kocId: string) {
  const { data, error } = await table().select('id,file_name,created_at').eq('koc_id', kocId).order('file_name');
  check(error);
  return data!;
}

async function one(id: string) {
  const { data, error } = await table().select('id,storage_path,file_name').eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy ảnh.');
  return data;
}

export async function fileUrl(id: string) {
  const f = await one(id);
  const { data, error } = await storage().createSignedUrl(f.storage_path, 60);
  check(error);
  return { url: data!.signedUrl };
}

export async function deleteFile(id: string) {
  await remove([await one(id)]);
}

/** Gọi trước khi xoá KOC: bảng tự xoá theo, còn file trong kho thì không. */
export async function removeKocFiles(kocId: string) {
  const { data, error } = await table().select('id,storage_path').eq('koc_id', kocId);
  if (error?.code === '42P01' || error?.code === 'PGRST205') return;
  check(error);
  if (data!.length) await remove(data!);
}

/** Gộp KOC trùng: ảnh đi theo bản giữ lại. */
export async function moveFiles(keepId: string, removeId: string) {
  const { error } = await table().update({ koc_id: keepId }).eq('koc_id', removeId);
  if (error?.code !== '42P01' && error?.code !== 'PGRST205') check(error);
}
