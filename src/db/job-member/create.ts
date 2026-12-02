import 'server-only';

import type { Prisma } from '@prisma/client';

export async function createJobMember(
  tx: Prisma.TransactionClient,
  data: Prisma.JobMemberCreateInput,
) {
  return tx.jobMember.create({ data });
}
