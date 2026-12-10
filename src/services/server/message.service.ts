import 'server-only';

import { GenerationStatus, MessageAuthor } from '@prisma/client';

import { createConversation } from '@/db/conversation/create';
import { isJobExist } from '@/db/job/read';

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

  return await createConversation({
    data: {
      uid,
      job: {
        connect: {
          jobId: job.jobId,
        },
      },
      author,
      message,
      generationStatus,
    },
    includeMedia: true,
  });
}

export const message = {
  create: createMsg,
};
