import { prisma } from '@/lib/prisma';

export async function getJobByIdForUser(jobId: string, uid: string) {
  return prisma.job.findFirst({
    where: {
      jobId,
      OR: [{ uid }, { members: { some: { uid } } }],
    },
    include: {
      chat: true,
      quotes: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}
