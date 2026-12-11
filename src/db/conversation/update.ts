import 'server-only';

import { GenerationStatus, Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';

export async function updateMessage({
  uid,
  jobId,
  messageId,
  data,
}: {
  uid: string;
  jobId: string;
  messageId: string;
  data: Prisma.ConversationUpdateManyMutationInput;
}) {
  const result = await prisma.conversation.updateMany({
    where: {
      msgId: messageId,
      jobId,
      uid,
    },
    data,
  });

  if (result.count === 0) {
    throw new Error('Message not found or unauthorized');
  }

  return result;
}

export async function updateGenerationStatus({
  uid,
  jobId,
  messageId,
  status,
}: {
  uid: string;
  jobId: string;
  messageId: string;
  status: GenerationStatus;
}) {
  return prisma.conversation.updateMany({
    where: {
      msgId: messageId,
      uid,
      jobId,
      generationStatus: 'STREAMING',
    },
    data: {
      generationStatus: status,
    },
  });
}

export async function completeGeneration({
  uid,
  jobId,
  messageId,
  content,
}: {
  uid: string;
  jobId: string;
  messageId: string;
  content: string;
}) {
  const result = await prisma.conversation.updateMany({
    where: {
      msgId: messageId,
      uid,
      jobId,
      generationStatus: 'STREAMING',
    },
    data: {
      message: content,
      generationStatus: 'COMPLETED',
      errorMessage: null,
    },
  });

  if (result.count !== 1) {
    throw new Error('Generation is no longer active');
  }
}
