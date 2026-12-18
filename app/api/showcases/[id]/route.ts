import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { deleteShowcase, updateShowcase } from '@/lib/server/repos/showcases';

const url = z.string().max(1000).regex(/^https?:\/\//i);
const num = z.number().int().nonnegative().nullable();

export const PATCH = route(async ({ req, params }) => {
  const body = await readBody(req, z.object({
    title: z.string().trim().min(1).max(200),
    brand: z.string().trim().max(200).nullable(),
    summary: z.string().max(5000).nullable(),
    cover_url: url.nullable(),
    items: z.array(z.object({ name: z.string().max(200), profile_url: url.nullable(), video_url: url, views: num, likes: num, comments: num })).max(1000),
    published: z.boolean(),
    refresh: z.boolean(),
  }).partial());
  await updateShowcase(uuid(params.id), body);
  return ok(true);
}, 'admin');

export const DELETE = route(async ({ params }) => {
  await deleteShowcase(uuid(params.id));
  return ok(true);
}, 'admin');
