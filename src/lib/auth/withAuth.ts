import 'server-only';

import { NextRequest, NextResponse } from 'next/server';

import { logger } from '../logger';
import { getUserId } from './user';

export async function withAuth(
  handler: (uid: string) => Response | Promise<Response>,
  req?: NextRequest,
): Promise<Response> {
  try {
    const authHeader = req?.headers?.get('authorization');

    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : undefined;

    const cookieToken = req ? req.cookies.get('token')?.value : undefined;

    const token = bearerToken || cookieToken;

    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { uid } = await getUserId(token);

    return await handler(uid);
  } catch (error) {
    logger.error(`${error}`);
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
}

export async function withServerActionAuth<T>(
  handler: (uid: string) => Promise<T>,
): Promise<T> {
  const { uid } = await getUserId();
  return handler(uid);
}
