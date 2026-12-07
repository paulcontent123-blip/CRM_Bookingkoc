import { ok, readBody, route } from '@/lib/server/api';
import { createCampaign, listCampaigns } from '@/lib/server/repos/campaigns';
import { campaignCreateSchema } from '@/lib/server/validation';

export const GET = route(async () => ok(await listCampaigns()));

export const POST = route(async ({ req }) => ok(await createCampaign(await readBody(req, campaignCreateSchema)), 201));
