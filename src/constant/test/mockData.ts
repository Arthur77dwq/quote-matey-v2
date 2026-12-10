import { getAllMessage } from '@/db/conversation/read';

export function getMockedMessage({
  uid,
  jobId,
  messageIdPrefix = 'test',
}: {
  messageIdPrefix?: string;
  uid: string;
  jobId: string;
}): Awaited<ReturnType<typeof getAllMessage>> {
  const timestamp = new Date('2026-12-10T12:16:00.143Z');
  return [
    {
      msgId: `${messageIdPrefix}-0`,
      jobId: jobId,
      uid: uid,
      author: 'USER',
      message: '',
      generationStatus: 'COMPLETED',
      errorMessage: 'Empty AI response',
      createdAt: timestamp,
      updatedAt: timestamp,
      media: [],
    },
    {
      msgId: `${messageIdPrefix}-1`,
      jobId: jobId,
      uid: uid,
      author: 'AI',
      message: '',
      generationStatus: 'FAILED',
      errorMessage: 'Empty AI response',
      createdAt: timestamp,
      updatedAt: timestamp,
      media: [],
    },
    {
      msgId: `${messageIdPrefix}-2`,
      jobId: jobId,
      uid: uid,
      author: 'USER',
      message: '',
      generationStatus: 'COMPLETED',
      errorMessage: 'Empty AI response',
      createdAt: timestamp,
      updatedAt: timestamp,
      media: [],
    },
    {
      msgId: `${messageIdPrefix}-3`,
      jobId: jobId,
      uid: uid,
      author: 'USER',
      message: '',
      generationStatus: 'COMPLETED',
      errorMessage: 'Empty AI response',
      createdAt: timestamp,
      updatedAt: timestamp,
      media: [],
    },
    {
      msgId: `${messageIdPrefix}-4`,
      jobId: jobId,
      uid: uid,
      author: 'AI',
      message: '',
      generationStatus: 'FAILED',
      errorMessage: 'Empty AI response',
      createdAt: timestamp,
      updatedAt: timestamp,
      media: [],
    },
    {
      msgId: `${messageIdPrefix}-5`,
      jobId: jobId,
      uid: uid,
      author: 'USER',
      message: '',
      generationStatus: 'COMPLETED',
      errorMessage: 'Empty AI response',
      createdAt: timestamp,
      updatedAt: timestamp,
      media: [],
    },
  ];
}
