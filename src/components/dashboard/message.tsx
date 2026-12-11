import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';
import { copyToClipboard } from '@/lib/utils/message';
import { Message, Part } from '@/types/chat';

import { Icon } from '../icon';
import UsageLimitNotification from '../ui/usage-limit-notification';
import { partRenderer } from './renderer';

export function MessageComponent({
  message,
  isLoading,
  reGenerate,
}: {
  message: Message[];
  isLoading: boolean;
  reGenerate: ({ id }: { id: string }) => void;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [message]);

  if (message.length <= 0) return null;

  return (
    <div className="w-full min-h-full px-4 sm:px-6 pt-20 pb-5">
      <div className="space-y-6">
        {message.map((message) => {
          const isUser = message.role === 'user';

          return (
            <div
              key={message.id}
              id={message.id}
              className={cn(
                `flex gap-4 ${isUser ? 'justify-end' : 'justify-start'}`,
              )}
            >
              <div className="flex flex-row items-end gap-1.5 max-w-2/3">
                {!isUser && (
                  <div className="relative shrink-0 w-10 h-10 rounded-xl bg-linear-to-br from-[#0a1628] to-[#1a3a5c] flex items-center justify-center shadow-lg">
                    <Icon name="Bot" className="w-5 h-5 text-white" />
                    {message.status !== 'completed' && (
                      <Icon
                        name="Info"
                        className="absolute -right-2  -bottom-1 size-3 text-red-600"
                        strokeWidth={4}
                      />
                    )}
                  </div>
                )}
                <div className="flex flex-col-reverse gap-1 items-end">
                  {message?.notification ? (
                    <UsageLimitNotification
                      variant="compact"
                      info={message.notification.info_text}
                      link_text={message.notification.link_text}
                      href="/pricing"
                    />
                  ) : (
                    message?.parts?.map((part: Part, i: number) =>
                      partRenderer({
                        part,
                        i,
                        message,
                        reGenerate,
                        copyToClipboard: (text: string, messageId: string) => {
                          copyToClipboard({ text, messageId, setCopiedId });
                        },
                        copiedId,
                      }),
                    )
                  )}
                </div>

                {isUser && (
                  <div className="shrink-0 w-10 h-10 rounded-xl bg-[#f57a0a] flex items-center justify-center shadow-lg">
                    <Icon name="User" className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex gap-4 justify-start">
            <div className="shrink-0 w-10 h-10 rounded-xl bg-linear-to-br from-[#0a1628] to-[#1a3a5c] flex items-center justify-center shadow-lg">
              <Icon name="Bot" className="w-5 h-5 text-white" />
            </div>
            <div className="bg-white border border-border/80 shadow-lg rounded-2xl px-5 py-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Icon name="Loader2" className="w-4 h-4 animate-spin" />
                <span className="text-sm">Crunching the numbers...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
