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

/** Thêm hoặc đổi trạng thái. KOC nhận job thuộc một campaign thì được đưa luôn vào campaign đó. */
export async function setJobKoc(jobId: string, kocId: string, status: string) {
  check((await db().from('job_koc').upsert({ job_id: jobId, koc_id: kocId, status }, { onConflict: 'job_id,koc_id' })).error);
  if (status !== 'accepted' && status !== 'done') return;
  const { data, error } = await db().from('jobs').select('campaign_id').eq('id', jobId).single();
  check(error);
  if (data?.campaign_id) {
    check((await db().from(TABLES.campaignKoc).upsert({ campaign_id: data.campaign_id, koc_id: kocId }, { onConflict: 'campaign_id,koc_id', ignoreDuplicates: true })).error);
  }
}

export async function removeJobKoc(jobId: string, kocId: string) {
  check((await db().from('job_koc').delete().eq('job_id', jobId).eq('koc_id', kocId)).error);
}
