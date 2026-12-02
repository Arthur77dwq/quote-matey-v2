import 'server-only';

import { cookies } from 'next/headers';

import { getUserId } from './user';

export async function getAuthUser() {
  const cookieStore = await cookies();

  const token = cookieStore.get('token')?.value;

  if (!token) {
    throw new Error('Unauthorized');
  }

  const { uid } = await getUserId(token);

  return { uid };
}
