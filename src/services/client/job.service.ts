import { apiJson } from '@/lib/api/json';
import { Job } from '@/types/chat';
import { JOBDETAILS } from '@/types/dashboard';

export const jobService = {
  getAll: () => apiJson<Job[]>('/api/jobs'),

  getRecent: () => apiJson<Job[]>('/api/jobs/recent'),

  getById: (jobId: string) =>
    apiJson<JOBDETAILS>(`/api/jobs?id=${encodeURIComponent(jobId)}`),
};
