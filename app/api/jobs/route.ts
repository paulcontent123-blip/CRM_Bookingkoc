import { ok, readBody, route } from '@/lib/server/api';
import { jobSchema } from '@/lib/server/job-schema';
import { createJob, listJobs } from '@/lib/server/repos/jobs';

export const GET = route(async () => ok(await listJobs()));
export const POST = route(async ({ req }) => ok(await createJob(await readBody(req, jobSchema)), 201));
