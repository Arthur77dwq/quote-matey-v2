import { NextResponse } from 'next/server';

import { withAuth } from '@/lib/auth/withAuth';
import { getUserQuotes } from '@/services/quote';

export async function GET() {
  return withAuth(async (uid) => {
    try {
      const quotes = await getUserQuotes(uid);
      return NextResponse.json({ quotes });
    } catch {
      return NextResponse.json(
        { error: 'Failed to load quotes.' },
        { status: 500 },
      );
    }
  });
}
