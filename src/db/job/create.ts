import 'server-only';

import type { Prisma } from '@prisma/client';

export async function createJob(
  tx: Prisma.TransactionClient,
  data: Prisma.JobCreateInput,
) {
  return tx.job.create({ data });
}
