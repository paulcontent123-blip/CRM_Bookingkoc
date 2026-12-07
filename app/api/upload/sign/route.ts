import { notImplemented, requireUser } from '@/lib/server/api';

export async function POST() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  return notImplemented();
}
