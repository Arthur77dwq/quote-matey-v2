import { GenerationStatus, MessageAuthor } from '@prisma/client';

import { STOPWORDS } from '@/constant/chat';
import { getAllMessage } from '@/db/conversation/read';
import { Message } from '@/types/chat';

export function createHistoryStream(messages: Message[]) {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: StreamEvent) => {
        controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
      };

      for (const message of messages) {
        const messageId = message.id;

        send({
          type: 'message_start',
          messageId,
          role: message.role,
          status: message.status,
        });

        for (const part of message.parts) {
          if ('text' in part) {
            send({
              type: 'text_delta',
              messageId,
              content: part.text,
              status: message.status,
            });
          }
        }

        if (message.notification) {
          send({
            type: 'notification',
            messageId,
            notification: message.notification,
            status: message.status,
          });
        }
        if (message.status === 'COMPLETED') {
          send({
            type: 'message_complete',
            messageId,
            status: message.status,
          });
        }
      }

      controller.close();
    },
  });
}

export function createStaticMessageStream(message: string) {
  const encoder = new TextEncoder();
  const messageId = crypto.randomUUID();

  const events = [
    {
      type: 'message_start',
      messageId,
    },
    {
      type: 'text_delta',
      messageId,
      content: message,
    },
    {
      type: 'message_complete',
      messageId,
    },
  ];

  return new ReadableStream({
    start(controller) {
      for (const event of events) {
        controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
      }

      controller.close();
    },
  });
}

export type StreamEvent =
  | {
      type: 'message_saved';
      tempId: string;
      messageId: string;
      status: GenerationStatus;
    }
  | {
      type: 'message_start';
      messageId: string;
      role: Message['role'];
      status: GenerationStatus;
    }
  | {
      type: 'text_delta';
      messageId: string;
      content: string;
      status?: GenerationStatus;
    }
  | {
      type: 'notification';
      messageId: string;
      notification: NonNullable<Message['notification']>;
      status: GenerationStatus;
    }
  | {
      type: 'message_complete';
      messageId: string;
      status: GenerationStatus;
    }
  | {
      type: 'error';
      messageId: string;
      code: string;
      message: string;
      retryable: boolean;
      status: GenerationStatus;
    };

export async function readAIStream(
  response: Response,
  onEvent: (event: StreamEvent) => void,
) {
  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status}`);
  }

  if (!response.body) {
    throw new Error('Response body is empty.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');

      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.trim()) continue;
        const event: StreamEvent = JSON.parse(line);

        onEvent(event);
      }
    }

    // Flush decoder and process remaining data
    buffer += decoder.decode();

    if (buffer.trim()) {
      const event: StreamEvent = JSON.parse(buffer);
      onEvent(event);
    }
  } finally {
    reader.releaseLock();
  }
}

type Conversation = Awaited<ReturnType<typeof getAllMessage>>[number];

export function mapAuthorToRole(author: MessageAuthor): Message['role'] {
  switch (author) {
    case 'USER':
      return 'user';

    case 'AI':
      return 'assistant';

    case 'SYSTEM':
      return 'model';
  }
}

export function mapConversationToMessage(conversation: Conversation): Message {
  return {
    id: conversation.msgId,
    status: conversation.generationStatus,
    role: mapAuthorToRole(conversation.author),
    parts: [
      ...(conversation.message ? [{ text: conversation.message }] : []),

      ...conversation.media.map((item) => ({
        inlineData: {
          mimeType: item.mimeType ?? 'application/octet-stream',
          data: item.url,
        },
      })),
    ],
  };
}

export function getMsg(message: Message[] | Message) {
  let msg: string;
  if (Array.isArray(message)) {
    msg = message[message.length - 1].parts
      .filter((x) => 'text' in x)
      .map((x) => x.text)
      .join(' ');

    if (msg.length < 1) {
      message.pop();
      msg = getMsg(message);
    }
  } else {
    msg = message.parts
      .filter((x) => 'text' in x)
      .map((x) => x.text)
      .join(' ');
  }

  return msg;
}

export function extractCurrectMessage(message: Message[] | Message) {
  const msg = getMsg(message);
  const hasMsg = !!msg;

  const hasImage = (
    Array.isArray(message) ? message[message.length - 1] : message
  ).parts.some(
    (x) => 'inlineData' in x && x.inlineData.mimeType === 'image/jpeg',
  );

  const hasVideo = (
    Array.isArray(message) ? message[message.length - 1] : message
  ).parts.some(
    (x) => 'inlineData' in x && x.inlineData.mimeType === 'video/mp4',
  );

  const msgIndexInPart = (
    Array.isArray(message) ? message[message.length - 1] : message
  ).parts?.findIndex((x) => 'text' in x);

  return {
    msg,
    msgIndexInPart,
    hasMsg,
    hasImage,
    hasVideo,
  };
}

type TopicScore = {
  term: string;
  score: number;
};

export function generateTopic(content: string, topN: number = 5): string[] {
  const stopWords = new Set<string>(STOPWORDS);

  // Tokenize and normalize
  const words: string[] = content
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((word: string) => word.length > 0 && !stopWords.has(word));

  // Generate n-grams (1 to 3 words)
  const ngrams: string[] = [];

  for (let n = 1; n <= 3; n++) {
    for (let i = 0; i <= words.length - n; i++) {
      ngrams.push(words.slice(i, i + n).join(' '));
    }
  }

  // Calculate term frequency
  const frequency = new Map<string, number>();

  for (const term of ngrams) {
    frequency.set(term, (frequency.get(term) ?? 0) + 1);
  }

  // Calculate TF-IDF scores
  const totalTerms = ngrams.length;
  const scores: TopicScore[] = [];

  if (totalTerms === 0) return [];

  for (const [term, count] of frequency) {
    const tf = count / totalTerms;
    const idf = 1;

    scores.push({
      term,
      score: tf * idf,
    });
  }

  // Rank by score
  scores.sort((a, b) => b.score - a.score);

  return scores.slice(0, Math.max(0, Math.floor(topN))).map(({ term }) => term);
}
