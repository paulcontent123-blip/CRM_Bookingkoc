import 'server-only';
import { IDENTITY_FIELDS, type KocIdentity } from '@/lib/identity';
import { HttpError } from '../api';
import { getSupabase } from '../supabase';

type Row = KocIdentity & { koc_id: string };
type DbError = { message: string; code?: string } | null;

const missingTable = (e: DbError) => !!e && (e.code === '42P01' || e.code === 'PGRST205');
const check = (error: DbError) => {
  if (missingTable(error)) throw new HttpError(503, 'Database chưa có bảng hồ sơ CCCD. Chạy "npm run db:migrate" rồi thử lại.');
  if (error) throw new Error(error.message);
};
const table = () => getSupabase().from('koc_identity');

export async function getIdentities(ids: string[]) {
  const map = new Map<string, Row>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await table().select('*').in('koc_id', ids.slice(i, i + 200));
    check(error);
    for (const r of data as Row[]) map.set(r.koc_id, r);
  }
  return map;
}

/** Ghi cả dòng: ô không truyền giá trị giữ nguyên nhờ được trộn với dòng cũ ở nơi gọi. */
export async function saveIdentities(rows: Row[]) {
  // Chỉ gửi cột extra khi có dữ liệu, để database chưa chạy migration mới vẫn lưu được hồ sơ.
  const withExtra = rows.some((r) => Object.keys(r.extra || {}).length);
  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500).map((r) => ({
      koc_id: r.koc_id,
      ...Object.fromEntries(IDENTITY_FIELDS.map((f) => [f, r[f] ?? null])),
      ...(withExtra && { extra: r.extra ?? {} }),
      updated_at: now,
    }));
    check((await table().upsert(chunk, { onConflict: 'koc_id' })).error);
  }
}

/** Gộp KOC trùng: bản giữ lại thắng, ô trống lấy từ bản bị gộp. Gọi trước khi xoá bản bị gộp. */
export async function mergeIdentity(keepId: string, removeId: string) {
  const { data, error } = await table().select('*').in('koc_id', [keepId, removeId]);
  if (missingTable(error)) return;
  check(error);
  const rows = data as Row[];
  const gone = rows.find((r) => r.koc_id === removeId);
  if (!gone) return;
  const keep = rows.find((r) => r.koc_id === keepId);
  await saveIdentities([{ koc_id: keepId, ...Object.fromEntries(IDENTITY_FIELDS.map((f) => [f, keep?.[f] || gone[f]])), extra: { ...gone.extra, ...keep?.extra } }]);
}
