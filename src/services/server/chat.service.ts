import 'server-only';

import { createChat as insertChat } from '@/db/chat/create';
import { createConversation } from '@/db/conversation/create';
import { createJob } from '@/db/job/create';
import { createJobMember } from '@/db/job-member/create';
import { prisma } from '@/lib/prisma';
import { generateTopic } from '@/lib/utils/chat';

async function createChat({ uid, message }: { uid: string; message: string }) {
  return prisma.$transaction(async (tx) => {
    // Create chat
    const chat = await insertChat(tx);

    // Create job
    const job = await createJob(tx, {
      uid,
      chat: {
        connect: { id: chat.id },
      },
      title: generateTopic(message).join(' '),
      description: message,
      scope: '',
      status: 'DRAFT',
    });

    // Assign ownership
    await createJobMember(tx, {
      job: {
        connect: { jobId: job.jobId },
      },
      uid,
      role: 'OWNER',
    });

    // Store initial message
    const conversation = await createConversation({
      tx,
      data: {
        job: {
          connect: { jobId: job.jobId },
        },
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

export const chat = {
  create: createChat,
};
