import { NextRequest, NextResponse } from 'next/server';

import { withAuth } from '@/lib/auth/withAuth';
import { logger } from '@/lib/logger';
import { canUserUseFeature } from '@/services/access';
import { QuoteAI } from '@/services/ai';
import { chat } from '@/services/server/chat.service';
import { message as msgService } from '@/services/server/message.service';

export async function POST(request: NextRequest) {
  return withAuth(async (uid) => {
    try {
      const { message, tempId, jobId } = await request.json();
      const context = await chat.getContext({ message, jobId, uid });

      if (
        context.lastConversation === null ||
        context.lastConversationRole === null
      ) {
        throw new Error(
          `context.lastConversation or context.lastConversationRole  is null jobId:${jobId}`,
        );
      }

      const isAvailable = await canUserUseFeature({
        firebase_uid: uid,
        image: context.hasImage,
        text: context.hasMsg,
      });
      if (!isAvailable) {
        logger.warn('Usage Limit exceed');
        return NextResponse.json(
          {
            role: 'assistant',
            notification: {
              link_text: 'Upgrade',
              info_text: 'Usage limit exceed.',
            },
            parts: [
              {
                text: 'Usage limit exceeded.',
              },
            ],
          },
          {
            status: 429,
          },
        );
      }

      let savedMessage = null;

      if (message) {
        savedMessage = await msgService.create({
          uid,
          message: context.msg,
          jobId,
          author: 'USER',
          generationStatus: 'COMPLETED',
        });
        context.data.push(message);
      }

      if (savedMessage === null)
        throw new Error(`User message is not saved ${jobId}`);

      const { preparedData, updatedUsageData } =
        await chat.prepareSystemInstruction(context);

      const stream = QuoteAI(preparedData);

      const msgContext = await chat.prepareMessageContext({
        lastConversation: context.lastConversation,
        lastConversationRole: context.lastConversationRole,
        uid,
        jobId,
      });

      if (msgContext === null) {
        throw new Error(`Message Context not found jobId:${jobId}`);
      }

      return new Response(
        chat.createReadableStream({
          savedMessage,
          tempId,
          updatedUsageData,
          newMsg: msgContext,
          stream,
          uid,
          jobId,
        }),
        {
          headers: {
            'Content-Type': 'application/x-ndjson',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          },
        },
      );
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logger.error(errorMessage);
      return NextResponse.json(
        {
          role: 'assistant',
          parts: [
            {
              text: '❌ Something went wrong. Please try again.',
            },
          ],
        },
        {
          status: 500,
        },
      );
    }
  }, request);
}
