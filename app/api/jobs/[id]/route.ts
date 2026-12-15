import { ok, readBody, route, uuid } from '@/lib/server/api';
import { jobSchema } from '@/lib/server/job-schema';
import { deleteJob, updateJob } from '@/lib/server/repos/jobs';

export const PATCH = route(async ({ req, params }) => {
  await updateJob(uuid(params.id), await readBody(req, jobSchema));
  return ok(true);
});

export const DELETE = route(async ({ params }) => {
  await deleteJob(uuid(params.id));
  return ok(true);
}, 'admin');
