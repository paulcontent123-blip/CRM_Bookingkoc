import { z } from 'zod';
import { ok, readBody, route, uuid } from '@/lib/server/api';
import { saveImage } from '@/lib/server/repos/ooh';

const n = z.number().finite().min(-10000).max(10000);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const layer = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), x: n, y: n, text: z.string().max(500), size: z.number().min(4).max(1000), color, bold: z.boolean(), align: z.enum(['left', 'center', 'right']) }),
  z.object({ type: z.literal('image'), x: n, y: n, w: z.number().min(1).max(10000), image: z.string().uuid() }),
]);
const schema = z.object({
  storage_path: z.string().regex(/^[0-9a-f-]{36}\.(png|jpg|webp|gif)$/),
  name: z.string().trim().min(1).max(200),
  design: z.object({ width: z.number().int().min(100).max(4000), height: z.number().int().min(100).max(4000), background: color, layers: z.array(layer).max(100) }).nullable().optional(),
});

export const POST = route(async ({ req, params }) => ok(await saveImage(uuid(params.id), await readBody(req, schema)), 201));
