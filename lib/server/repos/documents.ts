import 'server-only';
import { randomUUID } from 'node:crypto';
import type { SessionUser } from '@/types/auth';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';
import { DOC_MIME } from '../validation';

const BUCKET = 'documents';
const table = () => getSupabase().from(TABLES.documents);
const storage = () => getSupabase().storage.from(BUCKET);
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
const COLS = 'id,kind,name,file_name,mime,size,notes,koc_id,campaign_id,created_at,koc:koc_id(name),campaign:campaign_id(name)';

/** Hợp đồng/BBNT: mọi quyền. Template: chỉ admin. */
export function assertCanUpload(user: SessionUser, kind: string) {
  if (kind === 'template' && user.role !== 'admin') throw new HttpError(403, 'Chỉ admin được tải lên template.');
}

function checkFile(fileName: string, mime: string) {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (!DOC_MIME[ext]?.includes(mime)) throw new HttpError(400, 'Chỉ nhận PDF, Word, Excel, PNG, JPG, HEIC.');
  return ext;
}

export async function signUpload(user: SessionUser, v: { kind: string; file_name: string; mime: string; size: number }) {
  assertCanUpload(user, v.kind);
  const ext = checkFile(v.file_name, v.mime);
  const path = `${v.kind}/${randomUUID()}.${ext}`; // tên gốc không đưa vào đường dẫn
  const { data, error } = await storage().createSignedUploadUrl(path);
  check(error);
  return { path, signedUrl: data!.signedUrl };
}

export async function listDocuments(f: { kind?: string; kocId?: string; campaignId?: string; search?: string }) {
  let q = table().select(COLS).order('created_at', { ascending: false }).limit(500);
  if (f.kind) q = q.eq('kind', f.kind);
  else q = q.in('kind', ['contract', 'bbnt']);
  if (f.kocId) q = q.eq('koc_id', f.kocId);
  if (f.campaignId) q = q.eq('campaign_id', f.campaignId);
  if (f.search) q = q.ilike('name', `%${f.search.replace(/[%,"()]/g, ' ')}%`);
  const { data, error } = await q;
  check(error);
  return data!;
}

export async function createDocument(user: SessionUser, v: { kind: string; name: string; storage_path: string; file_name: string; mime: string; size: number; koc_id?: string | null; campaign_id?: string | null; notes?: string | null }) {
  assertCanUpload(user, v.kind);
  checkFile(v.file_name, v.mime);
  if (!new RegExp(`^${v.kind}/[0-9a-f-]{36}\\.[a-z]{3,4}$`).test(v.storage_path)) throw new HttpError(400, 'Đường dẫn file không hợp lệ.');
  const { data: found } = await storage().exists(v.storage_path).catch(() => ({ data: false }));
  if (!found) throw new HttpError(400, 'File chưa được tải lên.');
  const { data, error } = await table().insert({ ...v, uploaded_by: user.id }).select(COLS).single();
  if (error?.code === '23505') throw new HttpError(409, 'File này đã được lưu.');
  if (error?.code === '23503') throw new HttpError(404, 'Không tìm thấy KOC hoặc campaign.');
  check(error);
  return data!;
}

export async function downloadUrl(user: SessionUser, id: string) {
  const { data: d, error } = await table().select('kind,storage_path,file_name').eq('id', id).maybeSingle();
  check(error);
  if (!d?.storage_path) throw new HttpError(404, 'Không tìm thấy tài liệu.');
  // Hợp đồng thường có CCCD và số tài khoản.
  if (d.kind === 'contract' && user.role !== 'admin') throw new HttpError(403, 'Chỉ admin được tải hợp đồng.');
  const { data, error: e2 } = await storage().createSignedUrl(d.storage_path, 60, { download: d.file_name || true });
  check(e2);
  return { url: data!.signedUrl };
}

export async function deleteDocument(id: string) {
  const { data: d, error } = await table().select('storage_path').eq('id', id).maybeSingle();
  check(error);
  if (!d) throw new HttpError(404, 'Không tìm thấy tài liệu.');
  if (d.storage_path) { const { error: e2 } = await storage().remove([d.storage_path]); check(e2); }
  const { error: e3 } = await table().delete().eq('id', id);
  check(e3);
}
