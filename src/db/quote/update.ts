import { ActivityInitiator, Prisma, QuoteStatus } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { QuoteHealthChecks } from '@/lib/quote/parser';

export interface AppendQuoteVersionInput {
  quoteId: string;
  title: string;
  details: string;
  supportedContext?: string | null;
  health: QuoteHealthChecks;
  activityTitle: string;
  activityDescription?: string | null;
  initiator: ActivityInitiator;
  icon: string;
  status?: QuoteStatus;
}

export async function appendQuoteVersion(
  input: AppendQuoteVersionInput,
  tx?: Prisma.TransactionClient,
) {
  const execute = async (client: Prisma.TransactionClient) => {
    const latestVersion = await client.quoteVersion.findFirst({
      where: { quoteId: input.quoteId },
      orderBy: { versionNumber: 'desc' },
      select: { versionNumber: true },
    });

    const nextNumber = (latestVersion?.versionNumber ?? 0) + 1;

    const version = await client.quoteVersion.create({
      data: {
        quoteId: input.quoteId,
        version: `v${nextNumber}`,
        versionNumber: nextNumber,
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

    await client.quoteActivity.create({
      data: {
        quoteId: input.quoteId,
        versionId: version.versionId,
        title: input.activityTitle,
        description: input.activityDescription ?? null,
        initiator: input.initiator,
        icon: input.icon,
      },
    });

    const updatedQuote = await client.quote.update({
      where: { quoteId: input.quoteId },
      data: {
        currentVersionId: version.versionId,
        ...(input.status ? { status: input.status } : {}),
      },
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
