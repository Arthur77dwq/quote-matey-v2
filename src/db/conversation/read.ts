import 'server-only';

import { prisma } from '@/lib/prisma';

import { isJobExist } from '../job/read';

export async function getAllMessage({
  uid,
  jobId,
}: {
  uid: string;
  jobId: string;
}) {
  const job = await isJobExist({ uid, jobId });

  if (!job) {
    throw Error(`jobId ${jobId} is not associated with provided uid ${uid}`);
  }
  const data = await prisma.conversation.findMany({
    where: {
      jobId,
    },
    include: {
      media: true,
    },
    orderBy: {
      createdAt: 'asc',
    },
  });
  return data;
}

export async function getMessage({
  uid,
  jobId,
  msgId,
}: {
  msgId: string;
  uid: string;
  jobId: string;
}) {
  const job = await isJobExist({ uid, jobId });

  if (!job) {
    throw Error(`jobId ${jobId} is not associated with provided uid ${uid}`);
  }

  return await prisma.conversation.findUnique({
    where: {
      jobId,
      msgId,
    },
    include: {
      media: true,
    },
  });
}
