import { Api } from '@/lib/api/api';

async function getHistory(jobId: string): Promise<Response> {
  return Api(`/api/chat/history?jobId=${encodeURIComponent(jobId)}`, {
    method: 'GET',
  });
}

async function reGenerate({
  jobId,
  id,
}: {
  jobId: string;
  id: string;
}): Promise<Response> {
  return Api(`/api/chat/regenerate`, {
    method: 'POST',
    body: JSON.stringify({ jobId, id }),
  });
}

export const chatService = {
  getHistory,
  reGenerate,
};
