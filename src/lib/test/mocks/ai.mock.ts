import { vi } from 'vitest';

export const aiMocks = {
  generate: vi.fn(),
  generateStream: vi.fn(),

  MODELS: [
    {
      id: 'test-1',
      compatibility: 'google',
      priority: 1,
      temperature: 0.7,
      abortTimeout: 3000,
      model: 'model-1',
      maxOutputTokens: 1000,
    },
    {
      id: 'test-2',
      compatibility: 'openai',
      priority: 0,
      temperature: 0.7,
      abortTimeout: 3000,
      model: 'model-2',
      maxOutputTokens: 1000,
    },
  ],
};

vi.mock('@/lib/ai/ai', () => ({
  GoogleAI: class {
    generate = aiMocks.generate;
    generateStream = aiMocks.generateStream;
  },

  OpenAIGenAI: class {
    generate = aiMocks.generate;
    generateStream = aiMocks.generateStream;
  },
}));

vi.mock('@/constant/ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/constant/ai')>();

  return {
    ...actual,
    MODELS: aiMocks.MODELS,
  };
});
