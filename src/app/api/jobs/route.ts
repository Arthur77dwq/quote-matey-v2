import { NextRequest, NextResponse } from 'next/server';

import { getAllJob, getJobById } from '@/db/job/read';
import { withAuth } from '@/lib/auth/withAuth';
import { logger } from '@/lib/logger';

export function GET(request: NextRequest) {
  return withAuth(async (uid) => {
    try {
      const id = request.nextUrl.searchParams.get('id');
      if (id) {
        const job = await getJobById({ uid, jobId: id });
        return NextResponse.json(job, { status: 200 });
      } else {
        const allJob = await getAllJob({ uid });
        if (allJob) {
          return NextResponse.json(allJob, {
            status: 200,
          });
        } else {
          return NextResponse.json([], { status: 200 });
        }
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
  }, request);
}
