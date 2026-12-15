import 'server-only';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const db = () => getSupabase();
const check = (error: { message: string; code?: string } | null) => {
  if (error?.code === '23503') throw new HttpError(404, 'Job, KOC hoặc campaign không còn tồn tại.');
  if (error) throw new Error(error.message);
};

export async function listJobs() {
  const { data, error } = await db().from('jobs').select('*,campaign:campaign_id(name),members:job_koc(status)').order('created_at', { ascending: false }).limit(500);
  check(error);
  return data!;
}

export async function createJob(values: Record<string, unknown>) {
  const { data, error } = await db().from('jobs').insert(values).select('id').single();
  check(error);
  return data!;
}

export async function updateJob(id: string, patch: Record<string, unknown>) {
  const { data, error } = await db().from('jobs').update(patch).eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy job.');
}

export async function deleteJob(id: string) {
  const { data, error } = await db().from('jobs').delete().eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy job.');
}

export async function listJobKoc(jobId: string) {
  const { data, error } = await db().from('job_koc').select('status,koc:koc_id(id,name,platform_link,phone)').eq('job_id', jobId).order('created_at');
  check(error);
  return data!;
}

/** Thêm hoặc đổi trạng thái. KOC nhận job thuộc một campaign thì được đưa vào campaign đó kèm phí của job. */
export async function setJobKoc(jobId: string, kocId: string, status: string) {
  const [job, members, koc] = await Promise.all([
    db().from('jobs').select('campaign_id,status,slots,fee').eq('id', jobId).maybeSingle(),
    db().from('job_koc').select('koc_id,status').eq('job_id', jobId),
    db().from(TABLES.koc).select('status').eq('id', kocId).maybeSingle(),
  ]);
  for (const r of [job, members, koc]) check(r.error);
  if (!job.data || !koc.data) throw new HttpError(404, 'Job hoặc KOC không còn tồn tại.');

  const taken = (s?: string) => s === 'accepted' || s === 'done';
  const current = members.data!.find((m) => m.koc_id === kocId);
  const joining = !current || (taken(status) && !taken(current.status));
  if (joining && status !== 'declined') {
    // KOC đã nhận vẫn được đánh dấu hoàn thành sau khi job đóng.
    if (job.data.status === 'cancelled' || (job.data.status === 'done' && !current)) throw new HttpError(400, 'Job đã đóng, không thêm hoặc nhận thêm KOC được.');
    if (koc.data.status === 'blacklisted') throw new HttpError(400, 'KOC đang trong Blacklist.');
    if (taken(status) && job.data.slots && members.data!.filter((m) => m.koc_id !== kocId && taken(m.status)).length >= job.data.slots) {
      throw new HttpError(400, `Job đã đủ ${job.data.slots} KOC. Tăng "Số KOC cần" nếu muốn nhận thêm.`);
    }
  }

  check((await db().from('job_koc').upsert({ job_id: jobId, koc_id: kocId, status }, { onConflict: 'job_id,koc_id' })).error);
  const { campaign_id, fee } = job.data;
  if (!taken(status) || !campaign_id) return;
  check((await db().from(TABLES.campaignKoc).upsert({ campaign_id, koc_id: kocId, cast_amount: fee }, { onConflict: 'campaign_id,koc_id', ignoreDuplicates: true })).error);
  // Đã có trong campaign nhưng chưa ghi cast thì điền phí job, không ghi đè số đã có.
  if (fee) check((await db().from(TABLES.campaignKoc).update({ cast_amount: fee }).eq('campaign_id', campaign_id).eq('koc_id', kocId).is('cast_amount', null)).error);
}

export async function removeJobKoc(jobId: string, kocId: string) {
  check((await db().from('job_koc').delete().eq('job_id', jobId).eq('koc_id', kocId)).error);
}
