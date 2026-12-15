export const JOB_STATUS = { open: '🟢 Đang tuyển', done: '✅ Đã xong', cancelled: '❌ Đã hủy' } as const;
export const JOB_KOC_STATUS = { invited: 'Đã mời', accepted: 'Nhận job', declined: 'Từ chối', done: 'Đã hoàn thành' } as const;

export interface Job {
  id: string;
  title: string;
  campaign_id: string | null;
  campaign?: { name: string } | null;
  description: string | null;
  fee: number | null;
  slots: number | null;
  deadline: string | null;
  status: keyof typeof JOB_STATUS;
  owner_id?: string | null;
  members?: { status: keyof typeof JOB_KOC_STATUS }[];
}

export interface JobMember { status: keyof typeof JOB_KOC_STATUS; koc: { id: string; name: string; platform_link: string | null; phone: string | null } }
