import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { ChatPage } from '@/components/dashboard/chat';
import { getJobById } from '@/db/job/read';
import { getAuthUser } from '@/lib/auth/get-auth-user';
import { JOBDETAILS } from '@/types/dashboard';

import { DATA } from '../data';

type PageProps = {
  params: Promise<{
    jobId: string;
  }>;
};

export default async function Page({ params }: PageProps) {
  const { jobId } = await params;
  const { uid } = await getAuthUser();
  const filePath = path.join(process.cwd(), 'public/demoQuote.md');
  const markdown = await readFile(filePath, 'utf-8');
  const job = await getJobById({ uid, jobId });
  const formattedJob = job
    ? ({
        ...job,
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString(),
        analysisNote: job.analysisNote ?? '',
        technicalDetails: [],
        media: {
          images: [
            {
              id: 'demo-image-1',
              url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200',
              type: 'image/jpeg',
              name: 'Workspace',
            },
          ],
          videos: [
            {
              id: 'demo-video-1',
              url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
              type: 'video/mp4',
              name: 'Demo video',
              thumbnailUrl:
                'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1200',
            },
          ],
          audio: [
            {
              id: 'demo-audio-1',
              url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
              type: 'audio/mpeg',
              name: 'Demo audio',
            },
          ],
        },
        quote: {
          quoteId: 'demo-quote-1',
          version: '1.0',
          status: 'DRAFT',
          content: markdown,
          template: {
            name: 'professional',
            id: 'professional-template-003',
          },
        },
      } satisfies JOBDETAILS)
    : undefined;
  return (
    <ChatPage key={'specificChat'} {...{ data: DATA, job: formattedJob }} />
  );
}
