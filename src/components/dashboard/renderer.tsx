import { QuotePreview } from '@/app/dashboard/quotes/page';
import { useJob } from '@/context/JobContext';
import { useTab } from '@/context/TabContext';
import { Message, Part } from '@/types/chat';

import { Icon } from '../icon';
import { AttachementView } from './attachmentView';
import { ActivityView, ChatContent } from './chat';
import { JobDescription } from './jobDescription';

export const ComponentRender = ({ name }: { name: string }) => {
  const { job } = useJob();
  const { setTab } = useTab();

  const componentMap = {
    QuotePreview: () => <QuotePreview {...{ job }} />,
    ActivityView: () => <ActivityView />,
    ChatContent: () => <ChatContent />,
    AttachementView: () => <AttachementView job={job} />,
    JobDescription: () => <JobDescription job={job} setTab={setTab} />,
  };

  const renderComponent = componentMap[name as keyof typeof componentMap];

  return renderComponent ? renderComponent() : null;
};

export function partRenderer({
  part,
  message,
  i,
  reGenerate,
  copyToClipboard,
  copiedId,
}: {
  part: Part;
  i: number;
  message: Message;
  reGenerate: ({ id }: { id: string }) => void;
  copyToClipboard: (text: string, messageId: string) => void;
  copiedId: string | null;
}) {
  if ('inlineData' in part) {
    if (part.inlineData.mimeType === 'image/jpeg') {
      return (
        <img
          key={`${i}${message.id}img`}
          src={`data:image/jpeg;base64,${part.inlineData.data}`}
          className="rounded-2xl size-30 object-cover"
        />
      );
    } else {
      return (
        <video className="rounded-2xl size-30" key={`${i}${message.id}`}>
          <source src={part.inlineData.data} type="video/mp4" />
        </video>
      );
    }
  }

  if ('text' in part)
    return (
      <div
        key={`${i}${message.id}`}
        id={`${i}${message.id}`}
        className={`relative rounded-2xl px-5 py-2 min-h-10 flex justify-center items-center ${
          message.role === 'user'
            ? 'bg-[#0a1628] text-white'
            : 'bg-white border border-border/80 shadow-lg'
        }`}
      >
        <div
          id={`${message.id}-response`}
          className={`whitespace-pre-wrap leading-relaxed ${message.role === 'user' ? 'text-white' : 'text-foreground'}`}
        >
          {part?.text ? part?.text : 'thinking...'}
        </div>

        {/* Copy button for assistant messages */}
        {!(message.role === 'user') && (
          <div className="w-fit h-fit flex gap-2">
            {part.text && (
              <button
                onClick={() => copyToClipboard(part.text, message.id || '')}
                className="cursor-pointer absolute -bottom-8 left-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-[#0a1628]/20 transition-all "
              >
                {copiedId === message.id ? (
                  <Icon name="ClipboardCheck" className="w-3.5 h-3.5" />
                ) : (
                  <Icon name="Copy" className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            {message.status !== 'completed' && (
              <button
                onClick={() => reGenerate({ id: message.id })}
                className="cursor-pointer absolute -bottom-8 left-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-[#0a1628]/20 transition-all "
              >
                <Icon name="RotateCcw" className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    );
}
