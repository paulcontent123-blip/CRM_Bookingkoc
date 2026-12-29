import { ok, route, uuid } from '@/lib/server/api';
import { kocShowcases } from '@/lib/server/repos/showcases';

export const GET = route(async ({ params }) => ok(await kocShowcases(uuid(params.id))));
