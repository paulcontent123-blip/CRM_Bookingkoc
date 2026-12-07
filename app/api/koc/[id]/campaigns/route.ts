import { ok, route, uuid } from '@/lib/server/api';
import { kocCampaigns } from '@/lib/server/repos/koc';

export const GET = route(async ({ params }) => ok(await kocCampaigns(uuid(params.id))));
