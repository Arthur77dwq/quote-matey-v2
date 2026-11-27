import { GenerationStatus, MessageAuthor } from '@prisma/client';

import { isJobExist } from '@/db/job/read';
import { prisma } from '@/lib/prisma';
import { generateTopic } from '@/lib/utils/chat';

interface CreateChatInput {
  uid: string;
  message: string;
}

export async function createChat({ uid, message }: CreateChatInput) {
  return prisma.$transaction(async (tx) => {
    // 1. Create Chat
    const chat = await tx.chat.create({
      data: {},
    });

    // 2. Create Job
    const job = await tx.job.create({
      data: {
        uid,
        chatId: chat.id,

        // Temporary values until AI analysis
        title: generateTopic(message).join(' '),
        description: message,
        scope: '',

        status: 'DRAFT',
      },
    });

    // 3. Add job owner
    await tx.jobMember.create({
      data: {
        jobId: job.jobId,
        uid,
        role: 'OWNER',
      },
    });

    // 4. Store first user message
    const conversation = await tx.conversation.create({
      data: {
        jobId: job.jobId,
        uid,
        author: 'USER',
        message,
        generationStatus: 'COMPLETED',
      },
    });

    return {
      chatId: job.chatId,
      jobId: job.jobId,
      messageId: conversation.msgId,
    };
  });
}

export async function createMsg({
  uid,
  message,
  jobId,
  author,
  generationStatus,
}: {
  uid: string;
  message: string;
  jobId: string;
  author: MessageAuthor;
  generationStatus: GenerationStatus;
}) {
  const job = await isJobExist({ uid, jobId });

  if (!job) {
    throw Error(`jobId ${jobId} is not associated with provided uid ${uid}`);
  }

  return await prisma.conversation.create({
    data: { uid, jobId: job.jobId, author, message, generationStatus },
    include: {
      media: true,
    },
  });
}
