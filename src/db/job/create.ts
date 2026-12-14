import { JobMemberRole, JobStatus, Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';

export interface CreateJobWithChatInput {
  uid: string;
  title: string;
  description: string;
  scope: string;
  technicalDetails?: string | null;
  analysisNote?: string | null;
  status?: JobStatus;
}

export async function createJobWithChat(
  input: CreateJobWithChatInput,
  tx?: Prisma.TransactionClient,
) {
  const execute = async (client: Prisma.TransactionClient) => {
    const chat = await client.chat.create({ data: {} });

    return client.job.create({
      data: {
        uid: input.uid,
        chatId: chat.id,
        title: input.title,
        description: input.description,
        scope: input.scope,
        technicalDetails: input.technicalDetails ?? null,
        analysisNote: input.analysisNote ?? null,
        status: input.status ?? JobStatus.DRAFT,
        members: {
          create: {
            uid: input.uid,
            role: JobMemberRole.OWNER,
          },
        },
      },
      include: {
        chat: true,
        members: true,
      },
    });
  };

  if (tx) return execute(tx);
  return prisma.$transaction(execute);
}
