import { vi } from 'vitest';

export const usageMock = {
  ensure: vi.fn(),
  resetFreePlan: vi.fn(),
  reset: vi.fn(),
  update: vi.fn(),
};

vi.mock('@/services/usage.service', () => usageMock);
