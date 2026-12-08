import 'server-only';
import { getSupabase } from '../supabase';
import { importSheet } from './import';

const table = () => getSupabase().from('saved_sheets');
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function listSheets() {
  const { data, error } = await table().select('*').order('created_at');
  check(error);
  return data!;
}

/** Chỉ đọc sheet và ghi nhận số thay đổi, không ghi vào bảng KOC. */
async function inspect(url: string) {
  try {
    const r = await importSheet(url, false);
    return { add: r.add, update: r.update };
  } catch (e) {
    return { error: e instanceof Error ? e.message.slice(0, 200) : 'Lỗi' };
  }
}

export async function saveSheet(url: string, label: string) {
  const result = await inspect(url);
  const { error } = await table().upsert({ url, label, last_checked: new Date().toISOString(), last_result: result }, { onConflict: 'url' });
  check(error);
}

export async function removeSheet(id: string) {
  check((await table().delete().eq('id', id)).error);
}

export async function checkAllSheets() {
  const sheets = (await listSheets()).slice(0, 10);
  for (const s of sheets) check((await table().update({ last_checked: new Date().toISOString(), last_result: await inspect(s.url) }).eq('id', s.id)).error);
  return { checked: sheets.length };
}
