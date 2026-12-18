import { ActivityInitiator, Prisma, QuoteStatus } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { QuoteHealthChecks } from '@/lib/quote/parser';

export interface CreateQuoteWithInitialVersionInput {
  jobId: string;
  uid: string;
  title: string;
  details: string;
  supportedContext?: string | null;
  health: QuoteHealthChecks;
  activityTitle?: string;
  activityDescription?: string | null;
  initiator?: ActivityInitiator;
  icon?: string;
}

export async function createQuoteWithInitialVersion(
  input: CreateQuoteWithInitialVersionInput,
  tx?: Prisma.TransactionClient,
) {
  const execute = async (client: Prisma.TransactionClient) => {
    const quote = await client.quote.create({
      data: {
        jobId: input.jobId,
        uid: input.uid,
        status: QuoteStatus.DRAFT,
      },
    });

    const version = await client.quoteVersion.create({
      data: {
        quoteId: quote.quoteId,
        version: 'v1',
        versionNumber: 1,
        title: input.title,
        details: input.details,
        supportedContext: input.supportedContext ?? null,
      },
    });

    await client.quoteHealth.create({
      data: {
        versionId: version.versionId,
        ...input.health,
        checkedAt: new Date(),
      },
    });

    await client.quoteAccess.create({
      data: {
        quoteId: quote.quoteId,
        uid: input.uid,
      },
    });

    await client.quoteActivity.create({
      data: {
        quoteId: quote.quoteId,
        versionId: version.versionId,
        title: input.activityTitle ?? 'Quote created',
        description:
          input.activityDescription ?? 'Initial quote generated from chat.',
        initiator: input.initiator ?? ActivityInitiator.AI,
        icon: input.icon ?? 'file-plus',
      },
    });

    const updatedQuote = await client.quote.update({
      where: { quoteId: quote.quoteId },
      data: { currentVersionId: version.versionId },
      include: {
        currentVersion: {
          include: { health: true },
        },
        activities: {
          orderBy: { occurredAt: 'desc' },
          take: 10,
        },
      },
    });

    return { quote: updatedQuote, version };
  };

  if (tx) return execute(tx);
  return prisma.$transaction(execute);
}
