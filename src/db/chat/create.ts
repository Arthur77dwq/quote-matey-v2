import 'server-only';

import type { Prisma } from '@prisma/client';

export async function createChat(tx: Prisma.TransactionClient) {
  return tx.chat.create({
    data: {},
  });
}
