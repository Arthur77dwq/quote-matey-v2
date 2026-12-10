import { NextRequest, NextResponse } from 'next/server';

import { usage } from '@/services/server/usage.service';

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');

  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json(
      {
        success: false,
        message: 'Unauthorized',
      },
      {
        status: 401,
      },
    );
  }

  await usage.resetFreePlan();

  return NextResponse.json({
    success: true,
  });
}
