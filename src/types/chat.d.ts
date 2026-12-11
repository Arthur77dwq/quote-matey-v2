export type ApiError = {
  status?: number;
};

export type TextPart = {
  text: string;
};

export type InlineDataPart = {
  inlineData: {
    mimeType: string;
    data: string;
  };
};

export type Part = TextPart | InlineDataPart;
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'model';
  notification?: {
    info_text: string;
    link_text: string;
  };
  parts: Part[];
  status: GenerationStatus;
}

interface Job {
  analysisNote: string | null;
  createdAt: string;
  description: string;
  jobId: string;
  scope: string;
  status: JobStatus;
  technicalDetails: string | null;
  title: string;
  updatedAt: string;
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

export type StreamContext = {
  completed: boolean;
  cancelled: boolean;
  chunkCount: number;
  fullText: string;
  encoder: TextEncoder;
  encode: (event: StreamEvent) => void;

  send: (event: StreamEvent) => void;
  close: () => void;
  persist: (args: {
    uid: string;
    jobId: string;
    messageId: string;
    data: Prisma.ConversationUpdateManyMutationInput;
  }) => Promise<void>;
};

export type StreamChunk = {
  text?: string;
};

export type TopicScore = {
  term: string;
  score: number;
};

export type ConversationWithMedia = Prisma.ConversationGetPayload<{
  include: { media: true };
}>;

export type ConversationWithoutMedia = Prisma.ConversationGetPayload<
  Record<string, never>
>;
