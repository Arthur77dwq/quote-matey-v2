import { vi } from 'vitest';

import { StreamContext, StreamEvent } from '@/types/chat';

export function createMockStreamContext(): StreamContext {
  const encoder = new TextEncoder();
  return {
    cancelled: false,
    completed: false,
    fullText: '',
    chunkCount: 0,
    encoder,
    encode: (event: StreamEvent) => {
      return encoder.encode(JSON.stringify(event) + '\n');
    },
    send: vi.fn(),

    persist: vi.fn().mockResolvedValue(undefined),

    close: vi.fn(),
  };
}
