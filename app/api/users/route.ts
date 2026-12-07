import { notImplemented, requireUser } from '@/lib/server/api';

export async function GET() {
  const auth = await requireUser('admin');
  if (auth.error) return auth.error;
  return notImplemented();
}

export async function POST() {
  const auth = await requireUser('admin');
  if (auth.error) return auth.error;
  return notImplemented();
}
