import { OOH_FIELDS } from '@/lib/ooh';
import type { PressValues } from '@/lib/press';
import { ok, readBody, route } from '@/lib/server/api';
import { createAd, listAds } from '@/lib/server/repos/ooh';
import { pressSchema } from '@/lib/server/repos/press';

export const GET = route(async () => ok(await listAds()));
export const POST = route(async ({ req }) => ok(await createAd(await readBody(req, pressSchema(OOH_FIELDS)) as PressValues), 201));
