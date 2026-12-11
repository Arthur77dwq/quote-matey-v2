import 'server-only';

import { prisma } from '@/lib/prisma';

export async function isJobExist({
  uid,
  jobId,
}: {
  uid: string;
  jobId: string;
}) {
  const job = await prisma.job.findUnique({
    where: {
      uid,
      jobId,
    },
  });

  if (!job) {
    return null;
  }
  return job;
}

export async function getAllJob({ uid }: { uid: string }) {
  const jobs = await prisma.job.findMany({
    where: { uid },
    select: {
      jobId: true,
      analysisNote: true,
      description: true,
      scope: true,
      status: true,
      technicalDetails: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!jobs || jobs.length === 0) return null;

  return jobs;
}

export async function getJobById({
  uid,
  jobId,
}: {
  uid: string;
  jobId: string;
}) {
  const job = await prisma.job.findUnique({
    where: { uid, jobId },
    select: {
      jobId: true,
      analysisNote: true,
      description: true,
      scope: true,
      status: true,
      technicalDetails: true,
      title: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!job) return null;

  return job;
}
