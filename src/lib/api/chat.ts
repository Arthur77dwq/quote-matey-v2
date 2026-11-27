import { Message, TextPart } from '@/types/chat';

import { Api } from './api';

export async function Chat({
  jobId,
  messages,
}: {
  jobId: string;
  messages: Message[];
}): Promise<Message> {
  const data: Message = {
    id: '',
    role: 'assistant',
    parts: [],
    status: 'PENDING',
  };
  try {
    const response = await Api('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId,
        messages: messages,
      }),
    });

    if (response.redirected) {
      window.location.href = new URL(
        response.url,
        process.env.NEXT_PUBLIC_APP_URL,
      ).pathname;
    }

    if (response.body !== null) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let buffer = '';
      let accumulatedText = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, {
          stream: true,
        });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const event of lines) {
          const line = event.split('\n').find((line) => line);
          // console.log('lines', event, line);

          if (!line) continue;

          const payload = JSON.parse(line);
          data.id = payload?.id;
          const part = payload.parts[0] as TextPart;
          accumulatedText += part.text;

          switch (payload.type) {
            case 'start':
              // Create assistant message
              break;

            case 'delta':
              // Append content to assistant message
              break;

            case 'finish':
              // Mark assistant message as completed
              break;

            case 'error':
              // Handle generation error
              break;
          }
        }

        return { ...data, parts: [{ text: accumulatedText }] };
      }
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      let errorMessage: Message = {
        ...JSON.parse((error as Error).message),
      };

      if (error.message.includes('Failed to fetch')) {
        errorMessage = {
          id: '',
          status: 'COMPLETED',
          role: 'assistant',
          parts: [
            {
              text: 'Network error. Please check your connection and try again.',
            },
          ],
        };
      }
      return errorMessage;
    }
  }

  return {
    id: '',
    status: 'COMPLETED',
    role: 'assistant',
    parts: [
      {
        text: '❌ Something went wrong. Please try again.',
      },
    ],
  };
}
