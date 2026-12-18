import { prisma } from '@/lib/prisma';

export async function deleteQuoteForUser(quoteId: string, uid: string) {
  const existing = await prisma.quote.findFirst({
    where: {
      quoteId,
      uid,
    },
    select: { quoteId: true },
  });

  if (!existing) return false;

  await prisma.$transaction(async (tx) => {
    // Clear currentVersionId first because composite FK uses onDelete: Restrict
    await tx.quote.update({
      where: { quoteId },
      data: { currentVersionId: null },
    });
    await tx.quote.delete({
      where: { quoteId },
    });
  });

  return true;
}
