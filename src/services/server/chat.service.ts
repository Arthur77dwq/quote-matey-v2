import 'server-only';

import { GenerationStatus, MessageAuthor } from '@prisma/client';

import { createChat as insertChat } from '@/db/chat/create';
import { createConversation } from '@/db/conversation/create';
import { getAllMessage, getMessage } from '@/db/conversation/read';
import {
  completeGeneration,
  updateGenerationStatus,
  updateMessage,
} from '@/db/conversation/update';
import { createJob } from '@/db/job/create';
import { createJobMember } from '@/db/job-member/create';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import {
  buildPrompt,
  extractCurrectMessage,
  generateTopic,
  mapAuthorToRole,
  mapConversationToMessage,
} from '@/lib/utils/chat';
import {
  ConversationWithMedia,
  ConversationWithoutMedia,
  Message,
  StreamChunk,
  StreamContext,
  StreamEvent,
} from '@/types/chat';

import { message } from './message.service';
import { usage } from './usage.service';

async function createChat({ uid, message }: { uid: string; message: string }) {
  return prisma.$transaction(async (tx) => {
    // Create chat
    const chat = await insertChat(tx);

    // Create job
    const job = await createJob(tx, {
      uid,
      chat: {
        connect: { id: chat.id },
      },
      title: generateTopic(message).join(' '),
      description: message,
      scope: '',
      status: 'DRAFT',
    });

    // Assign ownership
    await createJobMember(tx, {
      job: {
        connect: { jobId: job.jobId },
      },
      uid,
      role: 'OWNER',
    });

    // Store initial message
    const conversation = await createConversation({
      tx,
      data: {
        job: {
          connect: { jobId: job.jobId },
        },
        uid,
        author: 'USER',
        message,
        generationStatus: 'COMPLETED',
      },
    });

    return {
      chatId: job.chatId,
      jobId: job.jobId,
      messageId: conversation.msgId,
    };
  });
}

async function generateEventAndPersist({
  messageId,
  stream,
  uid,
  jobId,
  newMsg,
  updatedUsageData,
  context,
}: {
  context: StreamContext;
  messageId: string;
  newMsg: {
    uid: string | null;
    jobId: string;
    msgId: string;
    author: MessageAuthor;
    message: string;
    generationStatus: GenerationStatus | null;
    errorMessage: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  stream: AsyncGenerator<StreamChunk, void, unknown>;
  uid: string;
  jobId: string;
  updatedUsageData: string[];
}) {
  try {
    context.send({
      type: 'message_start',
      messageId,
      role: mapAuthorToRole(newMsg.author),
      status: newMsg.generationStatus || 'PENDING',
    });

    for await (const chunk of stream) {
      if (context.cancelled) break;
      if (!chunk.text) continue;

      context.fullText += chunk.text;
      context.chunkCount++;

      context.send({
        type: 'text_delta',
        messageId,
        content: chunk.text,
      });

      if (context.chunkCount % 20 === 0) {
        await context.persist({
          uid,
          jobId,
          messageId,
          data: { message: context.fullText },
        });
      }
    }

    if (context.cancelled) {
      await context.persist({
        uid,
        jobId,
        messageId,
        data: {
          message: context.fullText,
        },
      });

      await updateGenerationStatus({
        uid,
        jobId,
        messageId,
        status: 'CANCELLED',
      });

      return;
    }

    if (!context.fullText.trim()) {
      await context.persist({
        uid,
        jobId,
        messageId,
        data: {
          message: context.fullText,
          errorMessage: 'Empty AI response',
        },
      });

      await updateGenerationStatus({
        uid,
        jobId,
        messageId,
        status: 'FAILED',
      });

      context.send({
        type: 'error',
        messageId,
        code: 'EMPTY_GENERATION',
        message: 'No response was generated. Please try again.',
        retryable: true,
        status: 'FAILED',
      });

      return;
    }

    // Save final content and status together.
    await completeGeneration({
      uid,
      jobId,
      messageId,
      content: context.fullText,
    });

    context.completed = true;

    try {
      await usage.update(updatedUsageData);
    } catch (error) {
      logger.error(`Failed to update usage: ${error}`);
    }

    context.send({
      type: 'message_complete',
      messageId,
      status: 'COMPLETED',
    });
  } catch (e) {
    if (context.cancelled) {
      try {
        await context.persist({
          uid,
          jobId,
          messageId,
          data: {
            message: context.fullText,
          },
        });

        await updateGenerationStatus({
          uid,
          jobId,
          messageId,
          status: 'CANCELLED',
        });
      } catch {
        logger.error('Failed to persist cancellation:');
      }

      return;
    }

    logger.error(`AI stream failed: ${e}`);

    try {
      await context.persist({
        uid,
        jobId,
        messageId,
        data: {
          message: context.fullText,
          generationStatus: 'FAILED',
          errorMessage: 'AI generation failed',
        },
      });
    } catch {
      logger.error('Failed to persist AI response:');
    }

    if (!context.cancelled) {
      context.send({
        type: 'error',
        status: 'FAILED',
        messageId,
        code: 'AI_GENERATION_FAILED',
        message: 'Something went wrong while generating your response.',
        retryable: true,
      });
    }
  } finally {
    context.close();
  }
}

function createStreamContext(
  controller: ReadableStreamDefaultController,
): StreamContext {
  let closed = false;

  return {
    completed: false,
    cancelled: false,
    chunkCount: 0,
    fullText: '',
    encoder: new TextEncoder(),
    encode(event: StreamEvent) {
      return this.encoder.encode(JSON.stringify(event) + '\n');
    },
    close() {
      closed = true;
      controller.close();
    },
    send(event) {
      if (closed || this.cancelled) return;

      controller.enqueue(this.encode(event));
    },

    async persist({ uid, jobId, messageId, data }) {
      await updateMessage({
        uid,
        jobId,
        messageId,
        data,
      });
    },
  };
}

async function getHistory({ uid, jobId }: { uid: string; jobId: string }) {
  const history = await getAllMessage({ uid, jobId });
  return history.map(mapConversationToMessage);
}

async function getContext({
  message,
  jobId,
  uid,
}: {
  message: Message[];
  jobId: string;
  uid: string;
}) {
  const history = await getHistory({ uid, jobId });
  const data: Message[] = [...history];
  const lastConversation =
    history.length > 0 ? history[history.length - 1] : null;
  const lastConversationRole = lastConversation ? lastConversation.role : null;
  return {
    ...extractCurrectMessage(message ? message : data),
    lastConversationRole,
    lastConversation,
    data,
  };
}

async function prepareMessageContext({
  lastConversation,
  lastConversationRole,
  uid,
  jobId,
}: {
  lastConversation: Message;
  lastConversationRole: string;
  uid: string;
  jobId: string;
}) {
  if (lastConversationRole === 'user') {
    return await message.create({
      uid,
      message: '',
      jobId,
      author: 'AI',
      generationStatus: 'STREAMING',
    });
  }
  return await getMessage({
    uid,
    jobId,
    msgId: lastConversation.id,
  });
}

async function prepareSystemInstruction({
  msgIndexInPart,
  data,
  msg,
  hasImage,
}: {
  msgIndexInPart: number;
  data: Message[];
  msg: string;
  hasImage: boolean;
}) {
  const messagePart = data[data.length - 1].parts[msgIndexInPart];
  const updatedUsageData: string[] = [];
  if (msgIndexInPart != null && msgIndexInPart >= 0) {
    if ('text' in messagePart) {
      messagePart.text = buildPrompt(msg, hasImage);
      const part = data[data.length - 1].parts.find((part) => 'text' in part);
      updatedUsageData.push(...(part?.text ? ['text'] : []));
    }
  } else {
    // If user message doesn't have text part (e.g. only image), add a new part for system instructions
    data[data.length - 1].parts.push({
      text: buildPrompt(null, hasImage),
    });
    updatedUsageData.push(...(hasImage ? ['image'] : []));
  }
  return { preparedData: data, updatedUsageData };
}

function createReadableStream({
  savedMessage,
  tempId,
  updatedUsageData,
  newMsg,
  stream,
  uid,
  jobId,
}: {
  savedMessage: ConversationWithoutMedia | ConversationWithMedia;
  tempId: string;
  updatedUsageData: string[];
  newMsg: ConversationWithoutMedia | ConversationWithMedia;
  stream: AsyncGenerator<StreamChunk, void, unknown>;
  uid: string;
  jobId: string;
}) {
  let context: StreamContext | undefined;
  const abortController = new AbortController();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      context = createStreamContext(controller);

      if (tempId && savedMessage !== null) {
        context.send({
          type: 'message_saved',
          tempId,
          messageId: savedMessage.msgId,
          status: savedMessage.generationStatus || 'COMPLETED',
        });
      }

      try {
        await chat.generateEventAndPersist({
          context,
          updatedUsageData,
          newMsg,
          messageId: newMsg.id,
          stream,
          uid,
          jobId,
        });
      } catch {
        logger.error('Stream execution failed:');
      }
    },

    async cancel(reason) {
      if (context) {
        context.cancelled = true;
      }

      abortController.abort(reason);
    },
  });
}

export const chat = {
  getContext,
  prepareMessageContext,
  prepareSystemInstruction,
  createReadableStream,
  createStreamContext,
  generateEventAndPersist,
  getHistory,
  create: createChat,
};
