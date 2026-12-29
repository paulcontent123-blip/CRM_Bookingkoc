import { z } from 'zod';

const money = z.number().int().nonnegative().nullable().optional();
const text = z.string().max(2000).nullable().optional();
const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).nullable().optional().transform((v) => (v === undefined ? undefined : v || null));
const KOC_STATUS = z.enum(['', 'active', 'pending', 'data_only', 'blacklisted']);
const CAMPAIGN_STATUS = z.enum(['planning', 'active', 'completed', 'cancelled']);

export const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(200) });

export const channelSchema = z.object({
  platform: z.string().max(30),
  link: text,
  handle: text,
  followers: money,
  cast_tt: money,
  cast_hd: money,
});

const kocFields = {
  channel_kind: z.enum(['person', 'page', 'group']).nullable(),
  name: z.string().trim().min(1).max(200),
  koc_type: z.string().max(30),
  status: KOC_STATUS,
  channels: z.array(channelSchema).max(20),
  platform_link: text,
  platform_type: text,
  followers: money,
  cast_tt: money,
  cast_hd: money,
  fee_type: z.enum(['free', 'affiliate', 'range', 'deal']).nullable().optional(),
  fee_max: money,
  fee_note: text,
  category: text,
  region: text,
  phone: text,
  email: text,
  bank_info: text,
  bank_account: text,
  notes: text,
};
export const kocCreateSchema = z.object(kocFields).partial().required({ name: true });
export const kocUpdateSchema = z.object(kocFields).partial();

export const paymentSchema = z.object({
  bank_account: z.string().trim().max(200),
  bank_holder: z.string().trim().max(200),
  bank_branch: z.string().trim().max(200),
  tax_id: z.string().trim().max(50),
});

const campaignFields = {
  owner_id: z.string().uuid().nullable(),
  name: z.string().trim().min(1).max(200),
  brand_name: text,
  status: CAMPAIGN_STATUS,
  total_budget: money,
  start_date: date,
  end_date: date,
  notes: text,
  is_list: z.boolean(),
};
export const campaignCreateSchema = z.object(campaignFields).partial().required({ name: true });
export const campaignUpdateSchema = z.object(campaignFields).partial();


export const assignSchema = z.object({ koc_id: z.string().uuid(), cast_amount: money });
export const unassignSchema = z.object({ koc_id: z.string().uuid() });

const password = z.string().min(8, 'Mật khẩu ít nhất 8 ký tự').max(100);
const ROLE = z.enum(['admin', 'koc_campaign']);
export const userCreateSchema = z.object({ email: z.string().trim().toLowerCase().email(), name: z.string().trim().min(1).max(100), role: ROLE, password });
export const userUpdateSchema = z.object({ name: z.string().trim().min(1).max(100), role: ROLE, active: z.boolean(), password }).partial();

export const DOC_KINDS = ['contract', 'bbnt', 'template'] as const;
export const DOC_MIME: Record<string, string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  heic: ['image/heic', 'image/heif'],
  heif: ['image/heif', 'image/heic'],
};
export const DOC_MAX_BYTES = 20 * 1024 * 1024;
const optId = z.string().uuid().nullable().optional();
export const docSignSchema = z.object({
  kind: z.enum(DOC_KINDS),
  file_name: z.string().trim().min(1).max(200),
  mime: z.string().max(150),
  size: z.number().int().positive().max(DOC_MAX_BYTES, 'File tối đa 20 MB'),
});
export const docCreateSchema = z.object({
  kind: z.enum(DOC_KINDS),
  name: z.string().trim().min(1).max(200),
  storage_path: z.string().max(300),
  file_name: z.string().trim().min(1).max(200),
  mime: z.string().max(150),
  size: z.number().int().positive().max(DOC_MAX_BYTES),
  koc_id: optId,
  campaign_id: optId,
  notes: text,
});
