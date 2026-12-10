import { vi } from 'vitest';

vi.mock('@/db/conversation/read', () => ({
  isJobExist: vi.fn(),
  getAllJob: vi.fn(),
  getJobById: vi.fn(),
}));

import { getAllMessage, getMessage } from '@/db/conversation/read';
import { getAllJob, getJobById,isJobExist } from '@/db/job/read';

const JobRead = {
  mockedIsJobExist: vi.mocked(isJobExist),
  mockedGetAllJob: vi.mocked(getAllJob),
  mockedGetJobById: vi.mocked(getJobById),
};

export const mockedJob = { read: JobRead };

const ConversationRead = {
  mockedGetAllMessage: vi.mocked(getAllMessage),
  mockedGetMessage: vi.mocked(getMessage),
};
export const mockedConversation = { read: ConversationRead };
