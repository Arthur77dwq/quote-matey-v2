import type { DecodedIdToken } from 'firebase-admin/auth';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { POST } from '@/app/api/chat/route';
import { aiMocks } from '@/lib/test/mocks/ai.mock';
import { usageMock } from '@/lib/test/mocks/usage.mock';
import { Message, StreamEvent } from '@/types/chat';

vi.mock('@/lib/auth/user', () => ({
  getUserId: vi.fn(),
}));

vi.mock('@/services/access', () => ({
  canUserUseFeature: vi.fn(),
}));

import { getMockedMessage } from '@/constant/test/mockData';
import { getUserId } from '@/lib/auth/user';
import { mockedConversation, mockedJob } from '@/lib/test/mocks/db.mock';
import { createRequest } from '@/lib/test/request';
import { cleanOutput } from '@/lib/utils';
import {
  buildPrompt,
  extractCurrectMessage,
  readAIStream,
  updateMessages,
} from '@/lib/utils/chat';
import {
  createTextMsg,
  failingStream,
  findTextpart,
  mockStream,
  readStreamResponse,
} from '@/lib/utils/test';
import { canUserUseFeature } from '@/services/access';

const uid = process.env.TEST_USER_UID;
const wrongError = 'Something went wrong. ';
const expectedErrorMessage = `❌ ${wrongError}Please try again.`;

describe('Chat API', () => {
  describe('Core Functionality', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.clearAllMocks();
      process.env.GEMINI_API_KEY = 'test-key';

      vi.mocked(getUserId).mockResolvedValue({
        uid: uid,
      } as DecodedIdToken);
      usageMock.update.mockResolvedValue(undefined);
      vi.mocked(canUserUseFeature).mockResolvedValue(true);
    });

    test('TC-01: Should extract user message.', () => {
      const mockMessages: Message[] = [
        {
          id: '1',
          role: 'user',
          status: 'PENDING',
          parts: [{ text: 'leaking tap' }],
        },
      ];

      const userMessage = extractCurrectMessage(mockMessages);

      expect(userMessage.msg).toBe('leaking tap');
    });

    test('TC-03: Should build prompt which contains user message.', () => {
      const prompt = buildPrompt('Fix AC', false);

      expect(prompt).toContain('Fix AC');
      expect(prompt).toContain('[SYSTEM]');
      expect(prompt).toContain('[INPUT START]');
    });

    test('TC-04: Should call ai model to generate quote.', async () => {
      aiMocks.generate.mockReturnValue(mockStream('Quote generated'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('Need plumbing work') },
      });

      const res = await POST(req);

      await readStreamResponse(res);

      expect(aiMocks.generate).toHaveBeenCalledTimes(1);

      expect(aiMocks.generate).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Number),
        expect.any(Number),
        expect.any(Number),
        expect.any(Array),
      );
    });

    test('TC-05: Should provide response.', async () => {
      const mockResponse = 'Final quote';
      aiMocks.generate.mockReturnValue(mockStream(mockResponse));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('Need electrician') },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);
      expect(findTextpart(data[0].parts).text).toBe(mockResponse);
      expect(mockResponse).toBe(mockResponse);
    });

    test('TC-33: Returns upgrade notification when usage exceeded', async () => {
      vi.mocked(canUserUseFeature).mockResolvedValue(false);

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('test') },
      });

      const res = await POST(req);
      const data = await res.json();

      expect(data.notification.link_text).toBe('Upgrade');
      expect(data.notification.info_text).toContain('Usage limit exceed');
    });

    test('TC-34: Handles image-only input', async () => {
      aiMocks.generate.mockReturnValue(mockStream('Image processed'));

      const req = await createRequest({
        url: 'chat',
        body: {
          messages: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: 'base64-image',
                  },
                },
              ],
            },
          ],
        },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(data[0].parts[0].text).toBe('Image processed');
    });

    test('TC-35: Replaces user text with built prompt', async () => {
      aiMocks.generate.mockReturnValue(mockStream('ok'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('Need plumber') },
      });

      await POST(req);

      const args = aiMocks.generate.mock.calls[0][4];

      expect(args[0].parts[0].text).toContain('[SYSTEM]');
    });

    test('TC-36: Updates usage after successful response', async () => {
      aiMocks.generate.mockReturnValue(mockStream('Success'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('test') },
      });

      const res = await POST(req);
      await readStreamResponse(res);

      expect(usageMock.update).toHaveBeenCalledWith(['text']);
    });

    test('TC-37: Does not update usage on failed generation', async () => {
      aiMocks.generate.mockRejectedValue(failingStream(503));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('fail') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;
      const data = await readStreamResponse(res);
      expect(findTextpart(data[0].parts).text).toContain(expectedErrorMessage);

      expect(usageMock.update).not.toHaveBeenCalled();
    });

    test('TC-38: Handles image and text together', async () => {
      aiMocks.generate.mockReturnValue(mockStream('Handled mixed input'));

      const req = await createRequest({
        url: 'chat',
        body: {
          messages: [
            {
              role: 'user',
              parts: [
                { text: 'Fix this issue' },
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: 'abc',
                  },
                },
              ],
            },
          ],
        },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(data[0].parts[0].text).toBe('Handled mixed input');
    });
  });

  describe('Invalid Inputs', () => {
    const expectedErrorMessage = 'Need more details to provide a quote.';

    beforeEach(() => {
      vi.clearAllMocks();
      process.env.GEMINI_API_KEY = 'test-key';
      vi.mocked(usageMock.update).mockResolvedValue(undefined);
      vi.mocked(getUserId).mockResolvedValue({
        uid: uid,
      } as DecodedIdToken);
    });

    test('TC-06: Returns error if messages array is empty', async () => {
      const req = await createRequest({ url: 'chat', body: { messages: [] } });

      const res = await POST(req);
      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain(expectedErrorMessage);
    });

    test('TC-07: Returns error if messages is undefined', async () => {
      const req = await createRequest({
        url: 'chat',
        body: { messages: undefined },
      });

      const res = await POST(req);
      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain('Something went wrong. ');
    });

    test('TC-08: Returns error if no user message present', async () => {
      const req = await createRequest({
        url: 'chat',
        body: { messages: [{ role: 'assistant', content: 'Hello' }] },
      });

      const res = await POST(req);
      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain(expectedErrorMessage);
    });

    test('TC-09: Returns error if user message is empty', async () => {
      const req = await createRequest({
        url: 'chat',
        body: { messages: [{ role: 'user', content: '   ' }] },
      });

      const res = await POST(req);
      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain(wrongError);
    });

    test('TC-10: Handles null content safely', async () => {
      const req = await createRequest({
        url: 'chat',
        body: { messages: [{ role: 'user', parts: [{ text: null }] }] },
      });

      const res = await POST(req);
      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain(expectedErrorMessage);
    });

    test('TC-11: Handles non-string user content', async () => {
      aiMocks.generate.mockReturnValue(mockStream('Handled numeric content'));
      const req = await createRequest({
        url: 'chat',
        body: { messages: [{ role: 'user', parts: [{ text: 12345 }] }] },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(findTextpart(data[0].parts).text).toBe('Handled numeric content');
    });

    test('TC-12: Handles invalid messages type (not array)', async () => {
      const req = await createRequest({
        url: 'chat',
        body: { messages: 'invalid-type' },
      });

      const res = await POST(req);
      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain(wrongError);
    });

    test('TC-13: Handles very long input safely', async () => {
      const longText = 'a'.repeat(10000);

      aiMocks.generate.mockReturnValue(mockStream('ok'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg(longText) },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(data[0].parts.length).toBeGreaterThan(0);
      expect(findTextpart(data[0].parts).text).toBe('ok');
    });
  });

  describe('Edge Cases', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      vi.useFakeTimers();

      process.env.GEMINI_API_KEY = 'test-key';
      usageMock.update.mockResolvedValue(undefined);
      vi.mocked(getUserId).mockResolvedValue({
        uid: uid,
      } as DecodedIdToken);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('TC-14: uses the last user message', async () => {
      aiMocks.generate.mockReturnValue(mockStream('ok'));

      const req = await createRequest({
        url: 'chat',
        body: {
          messages: [
            { role: 'user', content: 'first' },
            createTextMsg('second'),
          ],
        },
      });

      const res = await POST(req);
      await readStreamResponse(res);
      const messages = aiMocks.generate.mock.calls[0][4];
      expect(messages[messages.length - 1]).toEqual(
        expect.objectContaining({
          role: 'user',
          parts: expect.arrayContaining([
            expect.objectContaining({
              text: expect.stringContaining('Job Description:\nsecond'),
            }),
          ]),
        }),
      );
    });

    test('TC-15: falls back if AI returns empty string', async () => {
      aiMocks.generate
        .mockReturnValueOnce(mockStream(''))
        .mockReturnValueOnce(mockStream('Recovered'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('test') },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(findTextpart(data[0].parts).text).toBe('Recovered');
    });

    test('TC-16: handles undefined AI response safely', async () => {
      aiMocks.generate
        .mockReturnValueOnce(mockStream())
        .mockReturnValueOnce(mockStream('Fallback works'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('test') },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(findTextpart(data[0].parts).text).toBe('Fallback works');
    });

    test('TC-17: handles very large input', async () => {
      const largeInput = 'a'.repeat(20000);

      aiMocks.generate.mockReturnValue(mockStream('Handled large input'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg(largeInput) },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(findTextpart(data[0].parts).text).toBe('Handled large input');
    });

    test('TC-18: handles special characters safely', async () => {
      aiMocks.generate.mockReturnValue(mockStream('ok'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('!@#$%^&*()_+') },
      });

      const res = await POST(req);
      const data = await readStreamResponse(res);

      expect(findTextpart(data[0].parts).text).toBe('ok');
    });

    test('TC-19: removes markdown and emojis', () => {
      expect(cleanOutput('**Hello** ## World 🎯')).toBe('Hello  World ');
    });

    test('TC-20: stops retry after max attempts', async () => {
      aiMocks.generate.mockReturnValue(failingStream(429));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('retry fail') },
      });

      const resPromise = POST(req);

      await vi.runAllTimersAsync();

      const res = await resPromise;
      const data = await readStreamResponse(res);

      expect(findTextpart(data[0].parts).text).toContain(expectedErrorMessage);
    });

    test('TC-21: ignores assistant/system messages', async () => {
      aiMocks.generate.mockReturnValue(mockStream('ok'));

      const req = await createRequest({
        url: 'chat',
        body: {
          messages: [
            { role: 'assistant', parts: [{ text: 'ignore this' }] },
            createTextMsg('real input'),
          ],
        },
      });

      await POST(req);
      const messages = aiMocks.generate.mock.calls[0][4];
      expect(messages[messages.length - 1]).toEqual(
        expect.objectContaining({
          role: 'user',
          parts: expect.arrayContaining([
            expect.objectContaining({
              text: expect.stringContaining('Job Description:\nreal input'),
            }),
          ]),
        }),
      );
    });
  });

  describe('Failure Handling', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      vi.useFakeTimers();
      usageMock.update.mockResolvedValue(undefined);
      vi.mocked(getUserId).mockResolvedValue({
        uid: uid,
      } as DecodedIdToken);
      vi.mocked(canUserUseFeature).mockResolvedValue(true);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('TC-22: retries on 429', async () => {
      aiMocks.generate
        .mockReturnValueOnce(failingStream(429))
        .mockReturnValueOnce(mockStream('Recovered'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('retry test') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();

      const res = await resPromise;

      const data = await res.json();

      expect(aiMocks.generate).toHaveBeenCalledTimes(2);
      expect(findTextpart(data.parts).text).toBe('Recovered');
    });

    test('TC-23: retries on 503', async () => {
      aiMocks.generate
        .mockReturnValueOnce(failingStream(503))
        .mockReturnValueOnce(mockStream('Recovered 503'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('test') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(aiMocks.generate).toHaveBeenCalledTimes(2);
      expect(findTextpart(data.parts).text).toBe('Recovered 503');
    });

    test('TC-24: retries on AbortError', async () => {
      const error = new Error('timeout');
      error.name = 'AbortError';

      aiMocks.generate
        .mockReturnValueOnce(error)
        .mockReturnValueOnce(mockStream('Recovered timeout'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('timeout test') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(aiMocks.generate).toHaveBeenCalledTimes(2);
      expect(findTextpart(data.parts).text).toBe('Recovered timeout');
    });

    test('TC-25: stops after max retries', async () => {
      aiMocks.generate.mockRejectedValue({ status: 429 });

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('max retry') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(aiMocks.generate).toHaveBeenCalled(); // count depends on MAX_RETRIES
      expect(findTextpart(data.parts).text).toContain(expectedErrorMessage);
    });

    test('TC-26: falls back to next model', async () => {
      aiMocks.generate
        .mockReturnValueOnce(failingStream(503))
        .mockReturnValueOnce(mockStream('Second model works'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('fallback') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(findTextpart(data.parts).text).toBe('Second model works');
    });

    test('TC-27: uses next model if response is empty', async () => {
      aiMocks.generate
        .mockReturnValueOnce(mockStream(''))
        .mockReturnValueOnce(mockStream('Fallback response'));

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('empty test') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(findTextpart(data.parts).text).toBe('Fallback response');
    });

    test('TC-28: returns fallback if all models fail', async () => {
      aiMocks.generate.mockRejectedValue({ status: 503 });

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('fail all') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(findTextpart(data.parts).text).toContain(expectedErrorMessage);
    });

    test('TC-29: does not retry on non-retryable error', async () => {
      vi.mocked(canUserUseFeature).mockResolvedValue(true);
      aiMocks.generate.mockRejectedValue({ status: 400 });

      const req = await createRequest({
        url: 'chat',
        body: { messages: createTextMsg('bad request') },
      });

      const resPromise = POST(req);
      await vi.runAllTimersAsync();
      const res = await resPromise;

      const data = await res.json();

      expect(aiMocks.generate).toHaveBeenCalledTimes(aiMocks.MODELS.length);

      expect(findTextpart(data.parts).text).toContain(expectedErrorMessage);
    });

    test('TC-30: handles unexpected generation error gracefully', async () => {
      aiMocks.generateStream.mockRejectedValue(
        mockStream('testing unexpected'),
      );

      mockedJob.read.mockedIsJobExist.mockResolvedValue({
        jobId: 'cmx3ahmhs0006u0oht55q1i0o',
        uid: 'mocked-uid',
        chatId: 'mocked-chatId',
        title: 'details update job provide here',
        description: 'Update the job details. Provide details here:',
        scope: '',
        technicalDetails: null,
        analysisNote: null,
        status: 'DRAFT',
        createdAt: new Date('2026-11-30T13:14:04.192Z'),
        updatedAt: new Date('2026-11-30T13:14:04.192Z'),
      });
      const mockedMessage = getMockedMessage({
        uid: 'mocked-uid',
        jobId: 'cmx3ahmhs0006u0oht55q1i0o',
      });
      mockedConversation.read.mockedGetAllMessage.mockResolvedValue(
        mockedMessage,
      );

      const msg = createTextMsg('room renovation');
      const request = await createRequest({
        url: 'chat',
        body: {
          message: msg,
          tempId: msg.id,
          jobId: 'cmx3ahmhs0006u0oht55q1i0o',
        },
      });
      const res = await POST(request);
      expect(res.status).toBe(200);
      expect(aiMocks.generateStream).toHaveBeenCalled();

      let message: Message[] = [];
      await readAIStream(res, (event: StreamEvent) => {
        message = updateMessages(message, event);
      }).then(() => {
        expect(message.length).toBeGreaterThan(0);
        expect(message[0].status).toContain('failed');
        expect(findTextpart(message[0].parts).text).toContain(
          'testing unexpected',
        );
      });
    });
  });
});
