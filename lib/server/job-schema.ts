import { z } from 'zod';

export const jobSchema = z.object({
  title: z.string().trim().min(1).max(200),
  campaign_id: z.string().uuid().nullable(),
  description: z.string().max(5000).nullable(),
  fee: z.number().int().nonnegative().max(1e12).nullable(),
  slots: z.number().int().positive().max(10000).nullable(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  status: z.enum(['open', 'done', 'cancelled']),
  owner_id: z.string().uuid().nullable().optional(),
});
