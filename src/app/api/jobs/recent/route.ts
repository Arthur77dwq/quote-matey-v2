import { NextResponse } from 'next/server';

import { getAllJob } from '@/db/job/read';
import { withAuth } from '@/lib/auth/withAuth';
import { logger } from '@/lib/logger';

export function GET() {
  return withAuth(async (uid) => {
    try {
      const allJob = await getAllJob({ uid });
      if (allJob) {
        return NextResponse.json(allJob, {
          status: 200,
        });
      } else {
        return NextResponse.json([], { status: 200 });
      }
    } catch (e) {
      logger.error(`${e}`);
      return NextResponse.json(
        {
          msg: 'Something went Wrong',
        },
        { status: 500 },
      );
    }
  });
}
