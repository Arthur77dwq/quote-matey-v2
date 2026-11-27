import { NextRequest, NextResponse } from 'next/server';

import { getAllMessage } from '@/db/conversation/read';
import { withAuth } from '@/lib/auth/withAuth';
import { serverLogger } from '@/lib/logger';
import {
  createHistoryStream,
  mapConversationToMessage,
} from '@/lib/utils/chat';

export async function POST(request: NextRequest) {
  return withAuth(async (uid) => {
    try {
      const { jobId } = await request.json();

      const messages = await getAllMessage({
        uid,
        jobId,
      });
      // TODO: collect context of job by fetching message history
      // - prepare prompt to regenerate
      // - regenerate message and stream with relevent event
      // - maintain the identity of the message
      return new Response(
        createHistoryStream(messages.map(mapConversationToMessage)),
        {
          headers: {
            'Content-Type': 'application/x-ndjson; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
          },
        },
      );
    } catch (e) {
      serverLogger.error(`${e}`);
      return NextResponse.json(
        {
          role: 'assistant',
          parts: [
            {
              text: '❌ Something went wrong. Please try again.',
            },
          ],
        },
        {
          status: 500,
        },
      );
    }
  });
}
