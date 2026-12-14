import { prisma } from '@/lib/prisma';

export async function listQuotesForUser(uid: string) {
  return prisma.quote.findMany({
    where: {
      OR: [{ uid }, { access: { some: { uid } } }],
    },
    orderBy: { updatedAt: 'desc' },
    include: {
      job: {
        select: {
          jobId: true,
          title: true,
          status: true,
        },
      },
      currentVersion: {
        include: {
          health: true,
        },
      },
      _count: {
        select: {
          versions: true,
          activities: true,
        },
      },
    },
  });
}

export async function getQuoteByIdForUser(quoteId: string, uid: string) {
  return prisma.quote.findFirst({
    where: {
      quoteId,
      OR: [{ uid }, { access: { some: { uid } } }],
    },
    include: {
      job: {
        select: {
          jobId: true,
          chatId: true,
          title: true,
          status: true,
        },
      },
      currentVersion: {
        include: {
          health: true,
        },
      },
      versions: {
        orderBy: { versionNumber: 'desc' },
        include: {
          health: true,
        },
      },
      activities: {
        orderBy: { occurredAt: 'desc' },
      },
    },
  });
}
