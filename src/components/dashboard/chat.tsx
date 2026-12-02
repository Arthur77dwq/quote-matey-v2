'use client';

import { SubscriptionStatus } from '@prisma/client';
import * as Icons from 'lucide-react';
import {
  ChangeEvent,
  RefObject,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

import { ACTIONS } from '@/app/dashboard/actions';
import { newChat } from '@/app/dashboard/actions/chat';
import { DATA } from '@/app/dashboard/chat/data';
import { ActionAndStatsSidebar } from '@/app/dashboard/quotes/page';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { JobProvider, useJob } from '@/context/JobContext';
import { usePage } from '@/context/PageContext';
import { TabProvider, useTab } from '@/context/TabContext';
import { logger } from '@/lib/logger';
import { cn, formatCreatedAt, getTimeDifference } from '@/lib/utils';
import { readAIStream, StreamEvent } from '@/lib/utils/chat';
import { compressImage } from '@/lib/utils/compress-image';
import { fileToBase64 } from '@/lib/utils/image-to-base64';
import { prepareMessage } from '@/lib/utils/message';
import { chatService } from '@/services/client/chat.service';
import { jobService } from '@/services/client/job.service';
import { quoteService } from '@/services/client/quote.service';
import type { Job, Message } from '@/types/chat';
import { JOBDETAILS } from '@/types/dashboard';
import { IconKeys, PreviewFile } from '@/types/global';

import { Icon } from '../icon';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import ImagePreview from '../ui/images-preview-grid';
import { Input } from '../ui/input';
import { Separator } from '../ui/separator';
import { CustomSideBarTrigger } from './customSidebar';
import { MessageComponent } from './message';
import { NoHistory } from './noHistory';
import { RecentChats } from './recentChat';
import { ComponentRender } from './renderer';
import { TabNavigation } from './tabNavigation';

export function ChatHeader({ className }: { className?: string }) {
  const { job } = useJob();
  return (
    <div
      className={cn(
        'w-full h-13 pl-5 flex items-center bg-white border-b border-neutral-500/20',
        className,
      )}
    >
      <div className="w-fit h-full flex items-center justify-center gap-3">
        <span className="text-xs font-semibold text-neutral-700 flex items-center gap-2">
          <span>Job ID: </span>
          {job.jobId ? (
            <span>{job.jobId}</span>
          ) : (
            <Badge
              variant="secondary"
              className="rounded-full bg-neutral-200/40 shadow-xs font-semibold"
            >
              No job selected
            </Badge>
          )}
        </span>
        {job.status === 'DRAFT' && (
          <Badge
            variant="secondary"
            className="rounded-full bg-[#62AC6F]/10 shadow-xs font-semibold text-[#62AC6F] text-xs"
          >
            {job.status}
          </Badge>
        )}
        <Separator
          orientation="vertical"
          className="bg-neutral-500/20 h-2/3!"
        />
        {job.updatedAt && (
          <span className="w-fit flex text-xs font-semibold text-neutral-500/80 gap-2">
            <Icon name="CircleCheck" className="text-[#62AC6F] size-4.5" />
            <span>Autosaved {getTimeDifference(job.updatedAt)}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export function ChatDescription({ className }: { className?: string }) {
  const [title, setTitle] = useState<string>('Bathroom renovation');
  const [editable, setEditable] = useState(false);
  const toggleEdit = () => setEditable((prev) => !prev);
  const changeHandler = (
    event: ChangeEvent<HTMLInputElement, HTMLInputElement>,
  ) => setTitle(event.currentTarget.value);

  const { job } = useJob();

  return (
    job?.jobId && (
      <div
        className={cn(
          'w-full h-15 pl-5 flex flex-col justify-center bg-white border-b border-neutral-500/20',
          className,
        )}
      >
        <p className="text-sm font-semibold flex items-center gap-2">
          {editable ? (
            <form
              action={ACTIONS['changeChatTitle']}
              onSubmit={() => toggleEdit()}
              className="flex gap-2 h-full"
            >
              <input
                name="jobId"
                type="hiddden"
                value={job?.jobId}
                className="hidden"
              />
              <Input
                name="title"
                type="text"
                value={title}
                onChange={changeHandler}
                className="max-w-50 h-full border border-neutral-500/30"
              />
              <div className="w-fit flex items-center justify-center">
                <button
                  type="submit"
                  className="flex items-center justify-center cursor-pointer h-full aspect-square rounded-l-md border border-neutral-500/30 bg-neutral-200/50 border-r-0"
                >
                  <Icon
                    name="Check"
                    className="size-3 text-neutral-500"
                    strokeWidth={3}
                  />
                </button>
                <button
                  onClick={toggleEdit}
                  className="flex items-center justify-center cursor-pointer h-full aspect-square rounded-r-md border border-neutral-500/30 bg-red-500/50 border-l-0"
                >
                  <Icon
                    name="X"
                    className="size-3 text-neutral-500/90"
                    strokeWidth={3}
                  />
                </button>
              </div>
            </form>
          ) : (
            <span className="max-w-50 h-full text-nowrap overflow-hidden text-ellipsis">
              {title}
            </span>
          )}

          {!editable && (
            <button onClick={toggleEdit} className="cursor-pointer">
              <Icon
                name="PencilLine"
                className="size-3 text-neutral-500/90"
                strokeWidth={3}
              />
            </button>
          )}
        </p>
        {job?.jobId && job.createdAt && (
          <p className="text-[0.65rem] font-bold text-neutral-500/60">
            {formatCreatedAt(job.createdAt)}
          </p>
        )}
      </div>
    )
  );
}

export function InputArea({
  ref,
  disabled,
  filePicker,
  isLoading,
  input,
  onChange,
}: {
  ref?: RefObject<HTMLTextAreaElement | null>;
  onChange?: (x: string) => void;
  filePicker: () => void;
  disabled?: boolean;
  isLoading?: boolean;
  input: string;
}) {
  return (
    <div className="flex items-end gap-3 w-full">
      <button
        onClick={() => (disabled ? null : filePicker)}
        disabled={disabled}
        className="cursor-pointer shrink-0 size-12 rounded-full text-black flex items-center justify-center hover:opacity-90 transition-all"
      >
        <Icon name="Plus" />
      </button>
      <textarea
        ref={ref}
        name="message"
        placeholder="Describe the job... (e.g., 'Leaking tap, need new fitting')"
        rows={1}
        value={input}
        onChange={(e) => onChange && onChange(e.target.value)}
        disabled={disabled}
        className="w-full flex-1 resize-none bg-transparent px-4 py-3 text-foreground placeholder:overflow-hidden placeholder:whitespace-nowrap placeholder:text-muted-foreground focus:outline-none min-h-12 max-h-32"
        style={{ height: 'auto' }}
        onKeyDown={(e) => {
          if (!disabled)
            if (e.key === 'Enter' && !e.shiftKey && e.currentTarget.value) {
              e.preventDefault();
              const form = e.currentTarget.form;
              if (form) {
                form.requestSubmit();
              }
            }
        }}
        onInput={(e) => {
          const target = e.target as HTMLTextAreaElement;
          target.style.height = 'auto';
          target.style.height = `${Math.min(target.scrollHeight, 128)}px`;
        }}
      />
      <button
        type="submit"
        disabled={disabled}
        className="shrink-0 w-12 h-12 rounded-xl bg-linear-to-r from-[#0a1628] to-[#1a3a5c] text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-all shadow-lg"
      >
        {isLoading ? (
          <Icon name="Loader2" className="w-5 h-5 animate-spin" />
        ) : (
          <Icon name="Send" className="w-5 h-5" />
        )}
      </button>
    </div>
  );
}

export function ChatInput({
  ref,
  input,
  onChange,
  onSubmit,
  files,
  removeFileHandler,
  disabled,
  filePicker,
  isLoading,
}: {
  ref?: RefObject<HTMLTextAreaElement | null>;
  onChange?: (x: string) => void;
  input: string;
  onSubmit: (data: FormData) => void;
  files: PreviewFile[];
  removeFileHandler: (i: number) => void;
  filePicker: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}) {
  const submitHandler = (e: React.FormEvent<HTMLFormElement>) => {
    if (!disabled) {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      onSubmit(data);
    }
  };
  return (
    <form
      onSubmit={submitHandler}
      className="w-full h-fit px-5 flex flex-col items-center justify-center gap-3"
    >
      <p className="text-center text-xs font-semibold text-neutral-500/40 w-full">
        AI can mistakes. Always review before sending to customers.
      </p>

      <div className="w-full flex flex-col p-2 gap-3 bg-neutral-200/10 border border-neutral-500/40 rounded-xl shadow-lg">
        {/* Preview Grid */}
        <ImagePreview files={files} removeFile={removeFileHandler} />

        <InputArea
          ref={ref}
          onChange={onChange}
          filePicker={filePicker}
          disabled={disabled}
          isLoading={isLoading}
          input={input}
        />
      </div>
    </form>
  );
}

export function ChatContent() {
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [recent, setRecent] = useState<Job[]>([]);
  const [isHistoryLoaded, setIsHistoryLoaded] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const generationStarted = useRef<string | null>(null);
  const [files, setFiles] = useState<PreviewFile[]>([]);
  const { job } = useJob();

  const [suggestion] = useState([
    {
      suggest: 'create a quote for a bathroom renovation',
      fullPrompt:
        'create a quote for a bathroom renovation. Provide dimension of bathroom, and what needs to be done and how.',
    },
    {
      suggest: 'What materials do i need for this job?',
      fullPrompt: 'What materials do i need for this job? Explain job clearly.',
    },
    {
      suggest: 'Update the job details',
      fullPrompt: 'Update the job details. Provide details here:',
    },
  ]);
  const [isPending, startTransition] = useTransition();
  const { user } = useAuth();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const compressedFiles = await Promise.all(
      acceptedFiles.map(async (file) => {
        const compressed = await compressImage(file);

        return Object.assign(compressed, {
          preview: URL.createObjectURL(compressed),
          base64: await fileToBase64(compressed),
        });
      }),
    );
    setFiles((prev) => [...prev, ...compressedFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    noClick: true,
    accept: {
      'image/*': [],
    },
    multiple: true,
  });

  const onFileRemove = (i: number) => {
    setFiles((prev) => prev.filter((_, index) => index !== i));
  };

  const eventMapper = (event: StreamEvent) => {
    switch (event.type) {
      case 'message_saved': {
        setMessages((prev) => {
          const tempMessage = prev.find((msg) => msg.id === event.tempId);

          if (!tempMessage) return prev;

          const alreadyExists = prev.some((msg) => msg.id === event.messageId);

          if (alreadyExists) {
            return prev.filter((msg) => msg.id !== event.tempId);
          }

          return prev.map((msg) =>
            msg.id === event.tempId
              ? {
                  ...msg,
                  id: event.messageId,
                  status: 'saved',
                }
              : msg,
          );
        });

        break;
      }

      case 'message_start': {
        setMessages((prev) => [
          ...prev,
          {
            id: event.messageId,
            role: event.role,
            parts: [{ text: '' }],
            status: 'streaming',
          },
        ]);

        break;
      }

      case 'text_delta': {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === event.messageId
              ? {
                  ...msg,
                  parts: (() => {
                    const parts = [...msg.parts];
                    const lastPart = parts[parts.length - 1];

                    if (lastPart && 'text' in lastPart) {
                      parts[parts.length - 1] = {
                        text: lastPart.text + event.content,
                      };
                    } else {
                      parts.push({ text: event.content });
                    }

                    return parts;
                  })(),
                }
              : msg,
          ),
        );

        break;
      }

      case 'message_complete': {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === event.messageId ? { ...msg, status: 'completed' } : msg,
          ),
        );

        break;
      }

      case 'error': {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === event.messageId
              ? {
                  ...msg,
                  status: 'failed',
                  error: {
                    code: event.code,
                    message: event.message,
                    retryable: event.retryable,
                  },
                }
              : msg,
          ),
        );

        break;
      }
    }
  };

  const sendMessage = useCallback(
    async ({
      message,
      tempId,
    }: {
      tempId?: string;
      message?: { role: Message['role']; parts: Message['parts'] };
    }) => {
      if (job.jobId || tempId || message) {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tempId,
            message: message,
            jobId: job.jobId,
          }),
        });

        await readAIStream(response, eventMapper);
      }
    },
    [job.jobId],
  );

  const getHistory = useCallback(async () => {
    if (job.jobId) {
      const response = await chatService.getHistory(job.jobId);
      await readAIStream(response, eventMapper);
    }
  }, [job.jobId]);

  const reGenerate = useCallback(
    async ({ id, jobId }: { id: string; jobId: string }) => {
      const element = document.querySelector(`#${id}-response`);
      const response = await chatService.reGenerate({ jobId, id });

      if (element) element.innerHTML = response.statusText;
    },
    [],
  );

  const getAllRecent = useCallback(async () => {
    const data = await jobService.getAll();
    return data;
  }, []);

  const onSubmit = (data: FormData) => {
    if (!isLoading && !isPending) {
      setIsLoading(true);
      setInput('');

      const preparedMessage: Message = prepareMessage({
        text: data.get('message') as string,
        files: files as PreviewFile[],
      });

      setMessages((prev) => [...prev, preparedMessage]);
      if (job.jobId && preparedMessage) {
        sendMessage({ message: preparedMessage, tempId: preparedMessage.id });
        setIsLoading(false);
      } else {
        startTransition(async () => {
          const chatData = new FormData();
          chatData.append('message', JSON.stringify(preparedMessage));
          await newChat(chatData);
        });
        setIsLoading(false);
      }
    }
  };

  // Focus input after response
  useEffect(() => {
    if (!isLoading && !isPending && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isLoading, isPending]);

  useEffect(() => {
    const jobId = job.jobId;
    let cancelled: boolean;
    const loadHistory = async () => {
      try {
        setIsHistoryLoaded(false);
        await getHistory();

        if (!cancelled) {
          setIsHistoryLoaded(true);
        }
      } catch (e) {
        logger.error(`${e}`);
      }
    };

    const loadRecentJobs = async () => {
      try {
        const data = await getAllRecent();
        setRecent(data);
      } catch (e) {
        logger.error(`${e}`);
      }
    };

    if (jobId) {
      cancelled = false;
      loadHistory();
    } else {
      loadRecentJobs();
    }

    return () => {
      cancelled = true;
    };
  }, [job.jobId, getHistory, getAllRecent]);

  useEffect(() => {
    const jobId = job.jobId;

    if (!jobId || !isHistoryLoaded || messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];

    if (lastMessage.role !== 'user') return;

    // Prevent duplicate generation for this job
    if (generationStarted.current === jobId) return;

    generationStarted.current = jobId;

    sendMessage({}).catch(() => {
      generationStarted.current = null;
    });
  }, [job.jobId, isHistoryLoaded, messages, sendMessage]);

  useEffect(() => {
    if (user?.subscription?.[0]?.status === SubscriptionStatus.PAST_DUE) {
      toast.warning(
        'Your subscription is past due. Please update your payment information.',
        {
          id: 'subscription-past-due',
          duration: Infinity,
          closeButton: true,
        },
      );
    }
  }, [user?.subscription]);

  return (
    <div className="flex flex-1 min-h-0 min-w-0 w-full flex-col overflow-hidden">
      <div
        {...getRootProps()}
        className="relative flex flex-1 min-h-0 min-w-0 w-full flex-col overflow-hidden"
      >
        {isDragActive && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 text-white pointer-events-none">
            <p className="text-lg font-medium">Drop here</p>
          </div>
        )}

        <input
          {...getInputProps({
            accept: 'image/*',
            capture: 'environment',
          })}
        />

        {/* Messages */}
        <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto">
          {messages.length > 0 ? (
            <MessageComponent
              {...{
                reGenerate: ({ id }: { id: string }) =>
                  reGenerate({ id, jobId: job.jobId! }),
                message: messages,
                isLoading: isLoading || isPending,
              }}
            />
          ) : job.jobId === undefined && recent.length === 0 ? (
            <NoHistory
              className="justify-self-start"
              promptSetter={setInput}
              promptSuggestion={suggestion}
            />
          ) : (
            <RecentChats
              {...{
                data: recent,
                set: setInput,
                suggestion: suggestion.length > 0 ? suggestion[0] : null,
              }}
              className="h-full"
            />
          )}
        </div>

        {/* Input */}
        <div className="w-full shrink-0 flex justify-center py-2">
          <ChatInput
            ref={inputRef}
            {...{
              disabled: isLoading || isPending || input.length < 1,
              input,
              onSubmit,
              isLoading: isLoading || isPending,
              filePicker: open,
              files,
              removeFileHandler: onFileRemove,
              onChange: setInput,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function ChatUI({ data }: { data: typeof DATA }) {
  const { job } = useJob();
  const { tab, setTab } = useTab();

  return (
    <Tabs
      defaultValue="chat"
      value={tab.current}
      onValueChange={(value: string) => setTab({ current: value })}
      className="flex flex-1 min-h-0 min-w-0 w-full flex-col overflow-hidden"
    >
      {job.jobId && (
        <TabsList
          variant="line"
          className="w-full shrink-0 h-10 px-5 flex items-center justify-start bg-white border-b border-neutral-500/20 rounded-none"
        >
          <TabNavigation link={data.navigation.link} />
        </TabsList>
      )}

      {data.navigation.link.map((each) => (
        <TabsContent
          key={each.id}
          value={each.value}
          className="flex flex-1 min-h-0 min-w-0 w-full mt-0 overflow-hidden"
        >
          <ComponentRender name={each.linkTo} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function ActivityView() {
  return <h1>Activity View</h1>;
}

export function PreviewSidebar({ data }: { data: typeof DATA.sidebar }) {
  const { tab, setTab } = useTab();
  const { job } = useJob();
  return (
    <>
      <CustomSideBarTrigger />
      <Sidebar side="right" className="border-none pt-31">
        <section className="flex flex-1 min-h-0 min-w-0 w-full flex-col overflow-hidden">
          <Tabs
            defaultValue={data.navigation.link[0]?.value || 'quote_preview'}
            value={tab.current}
            onValueChange={(value: string) => setTab({ current: value })}
            className="flex flex-1 min-h-0 min-w-0 w-full flex-col overflow-hidden"
          >
            <SidebarHeader className="w-full shrink-0 h-fit py-0 px-5 flex flex-row justify-between bg-white border-b border-neutral-500/20 rounded-none">
              <TabsList
                variant="line"
                className="w-fit shrink-0 h-10 px-5 flex items-center justify-start bg-white rounded-none"
              >
                <TabNavigation link={data.navigation.link} />
              </TabsList>
              {job.jobId &&
                data.actions.map((action, index) => (
                  <Button
                    onClick={() =>
                      quoteService.reGenerateQuote({
                        quoteId: job.quote.quoteId || '',
                      })
                    }
                    key={index}
                    className="cursor-pointer flex items-center justify-center gap-2 rounded-md border border-neutral-500/20 bg-neutral-200/10 px-3 py-1 text-xs font-semibold text-neutral-900 hover:bg-neutral-200/20 hover:opacity-90 transition-all"
                  >
                    <Icon
                      name={action.icon as keyof typeof Icons | IconKeys}
                      className="w-5 h-5"
                    />
                    {action.name && (
                      <span className="text-xs text-neutral-900">
                        {action.name}
                      </span>
                    )}
                  </Button>
                ))}
            </SidebarHeader>
            <SidebarContent>
              <div className="flex flex-1 min-h-0 min-w-0 w-full mt-0 overflow-hidden">
                {data.navigation.link.map((each) => (
                  <TabsContent
                    key={each.id}
                    value={each.value}
                    className="flex flex-1 min-h-0 min-w-0 w-7/10 mt-0 overflow-hidden"
                  >
                    <ComponentRender name={each.linkTo} />
                  </TabsContent>
                ))}
                <ActionAndStatsSidebar
                  className="w-3/10"
                  {...{
                    onCopy: () => {},
                    onExport: () => {},
                    onMarkSent: () => {},
                    jobDetails: false,
                  }}
                />
              </div>
            </SidebarContent>
          </Tabs>
        </section>
      </Sidebar>
    </>
  );
}

export function ChatPage({
  data,
  job,
}: {
  data: typeof DATA;
  job?: JOBDETAILS;
}) {
  const { setPageInfo } = usePage();

  useEffect(() => {
    setPageInfo(data.header);
  }, [data, setPageInfo]);

  return (
    <JobProvider initialJob={job}>
      <Suspense
        fallback={
          <div className="min-h-full bg-linear-to-br from-slate-50 via-white to-orange-50/30 flex items-center justify-center">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Icon name="Loader2" className="w-5 h-5 animate-spin" />
              <span>Loading chat...</span>
            </div>
          </div>
        }
      >
        <SidebarProvider
          defaultOpen={false}
          className="
  h-[calc(100dvh-68px)]
  min-h-0
  w-full
  flex
  overflow-hidden
  [--sidebar-width:100vw]
  [--sidebar-width-mobile:100vw]
  lg:[--sidebar-width:50vw]
"
        >
          <div className="w-full h-full min-h-0 flex flex-col">
            {job && job.jobId && <ChatHeader />}

            <div className="flex flex-1 min-h-0 w-full">
              <div className="flex flex-1 min-h-0 min-w-0 w-full flex-col items-center">
                {job?.jobId && (
                  <div className="shrink-0 w-full">
                    <ChatDescription />
                  </div>
                )}
                <TabProvider
                  initial={{
                    current: data.navigation.link[0]?.value || 'chat',
                  }}
                >
                  <ChatUI {...{ data }} />
                </TabProvider>
              </div>
              <TabProvider initial={{ current: 'quote_preview' }}>
                {job?.jobId && <PreviewSidebar {...{ data: data.sidebar }} />}
              </TabProvider>
            </div>
          </div>
        </SidebarProvider>
      </Suspense>
    </JobProvider>
  );
}
