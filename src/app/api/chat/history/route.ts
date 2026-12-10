import { NextRequest, NextResponse } from 'next/server';

import { getAllMessage } from '@/db/conversation/read';
import { withAuth } from '@/lib/auth/withAuth';
import {
  createHistoryStream,
  mapConversationToMessage,
} from '@/lib/utils/chat';

export async function GET(request: NextRequest) {
  return withAuth(async (uid) => {
    const jobId = request.nextUrl.searchParams.get('jobId') as string;

    try {
      const messages = await getAllMessage({
        uid,
        jobId,
      });
      if (messages.length < 1) {
        return NextResponse.redirect(
          new URL('/dashboard/chat', process.env.NEXT_PUBLIC_APP_URL),
        );
      }
      return new Response(
        createHistoryStream(messages.map(mapConversationToMessage)),
        {
          headers: {
            'Content-Type': 'application/x-ndjson; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
          },
        },
      );
    } catch {
      return NextResponse.redirect(
        new URL('/dashboard/chat', process.env.NEXT_PUBLIC_APP_URL),
      );
    }
  }, request);
}
