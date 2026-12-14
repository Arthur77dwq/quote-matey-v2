import { QuoteStatus } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

import { withAuth } from '@/lib/auth/withAuth';
import {
  deleteUserQuote,
  getUserQuoteDetail,
  updateUserQuote,
} from '@/services/quote';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ quoteId: string }> },
) {
  return withAuth(async (uid) => {
    try {
      const { quoteId } = await context.params;
      const quote = await getUserQuoteDetail(quoteId, uid);

      if (!quote) {
        return NextResponse.json(
          { error: 'Quote not found.' },
          { status: 404 },
        );
      }

      return NextResponse.json({ quote });
    } catch {
      return NextResponse.json(
        { error: 'Failed to load quote.' },
        { status: 500 },
      );
    }
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ quoteId: string }> },
) {
  return withAuth(async (uid) => {
    try {
      const { quoteId } = await context.params;
      const body = await request.json();

      if (typeof body?.details !== 'string' || !body.details.trim()) {
        return NextResponse.json(
          { error: 'Quote details are required.' },
          { status: 400 },
        );
      }

      const validStatus =
        typeof body.status === 'string' &&
        Object.values(QuoteStatus).includes(body.status as QuoteStatus)
          ? (body.status as QuoteStatus)
          : undefined;

      const updated = await updateUserQuote({
        uid,
        quoteId,
        title: typeof body.title === 'string' ? body.title : undefined,
        details: body.details,
        changeNote:
          typeof body.changeNote === 'string' ? body.changeNote : undefined,
        status: validStatus,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Quote not found.' },
          { status: 404 },
        );
      }

      return NextResponse.json(updated);
    } catch {
      return NextResponse.json(
        { error: 'Failed to update quote.' },
        { status: 500 },
      );
    }
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ quoteId: string }> },
) {
  return withAuth(async (uid) => {
    try {
      const { quoteId } = await context.params;
      const deleted = await deleteUserQuote(quoteId, uid);

      if (!deleted) {
        return NextResponse.json(
          { error: 'Quote not found.' },
          { status: 404 },
        );
      }

      return NextResponse.json({ deleted: true, quoteId });
    } catch {
      return NextResponse.json(
        { error: 'Failed to delete quote.' },
        { status: 500 },
      );
    }
  });
}
