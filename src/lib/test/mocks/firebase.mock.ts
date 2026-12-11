import { vi } from 'vitest';

export const mockVerifyIdToken = vi.fn();

export const mockAuth = vi.fn(() => ({
  verifyIdToken: mockVerifyIdToken,
}));

export const mockFirebaseAdmin = {
  auth: mockAuth,
};
