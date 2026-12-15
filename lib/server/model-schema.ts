import { z } from 'zod';

const text = z.string().max(5000).nullable().optional();
const num = z.number().int().nonnegative().max(1e12).nullable().optional();

export const modelSchema = z.object({
  name: z.string().trim().min(1).max(200),
  status: z.enum(['pending', 'active', 'inactive', 'rejected']).optional(),
  photo_url: text, platform: text, channel_url: text, followers: num, engagement: text, niche: text,
  currency: z.enum(['VND', 'USD']).optional(),
  rate_min: num, rate_max: num, phone: text, email: text, location: text, bio: text, notes: text,
  portfolio: z.array(z.string().max(1000)).max(50).optional(),
});
