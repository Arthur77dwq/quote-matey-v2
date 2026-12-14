import { NextRequest, NextResponse } from 'next/server';

import { withAuth } from '@/lib/auth/withAuth';
import { restoreUserQuoteVersion } from '@/services/quote';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ quoteId: string }> },
) {
  return withAuth(async (uid) => {
    try {
      const { quoteId } = await context.params;
      const body = await request.json();

      if (
        typeof body?.targetVersionId !== 'string' ||
        !body.targetVersionId.trim()
      ) {
        return NextResponse.json(
          { error: 'targetVersionId is required.' },
          { status: 400 },
        );
      }

      const restored = await restoreUserQuoteVersion({
        uid,
        quoteId,
        targetVersionId: body.targetVersionId,
      });

      if (!restored) {
        return NextResponse.json(
          { error: 'Quote or target version not found.' },
          { status: 404 },
        );
      }

      return NextResponse.json(restored);
    } catch {
      return NextResponse.json(
        { error: 'Failed to restore quote version.' },
        { status: 500 },
      );
    }
  });
}
