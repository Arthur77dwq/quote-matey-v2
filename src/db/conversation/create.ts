import 'server-only';

import type { Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';

type CreateConversationInput = {
  data: Prisma.ConversationCreateInput;
  tx?: Prisma.TransactionClient;
  includeMedia?: boolean;
};

type ConversationWithMedia = Prisma.ConversationGetPayload<{
  include: { media: true };
}>;

type ConversationWithoutMedia = Prisma.ConversationGetPayload<
  Record<string, never>
>;

export function createConversation(
  input: CreateConversationInput & { includeMedia: true },
): Promise<ConversationWithMedia>;

export function createConversation(
  input: CreateConversationInput & { includeMedia?: false },
): Promise<ConversationWithoutMedia>;

export async function createConversation({
  data,
  tx,
  includeMedia = false,
}: CreateConversationInput) {
  const db = tx ?? prisma;

  return db.conversation.create({
    data,
    ...(includeMedia && {
      include: {
        media: true,
      },
    }),
  });
}
