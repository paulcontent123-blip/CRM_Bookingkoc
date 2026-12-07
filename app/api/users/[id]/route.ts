import { notImplemented, requireUser } from '@/lib/server/api';

export async function PATCH() {
  const auth = await requireUser('admin');
  if (auth.error) return auth.error;
  return notImplemented();
}

export async function DELETE() {
  const auth = await requireUser('admin');
  if (auth.error) return auth.error;
  return notImplemented();
}
