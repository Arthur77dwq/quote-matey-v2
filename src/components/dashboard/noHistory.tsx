import { cn } from '@/lib/utils';

import { Icon } from '../icon';

export function NoHistory({
  className,
  promptSetter,
  promptSuggestion,
}: {
  className?: string;
  promptSetter: (x: string) => void;
  promptSuggestion: { suggest: string; fullPrompt: string }[];
}) {
  return (
    <div
      className={cn(
        'flex flex-col justify-center items-center gap-5 w-full! max-w-90',
        className,
      )}
    >
      <div className="flex flex-col justify-center items-center gap-2">
        <span className="size-20 bg-neutral-500/10 rounded-full flex items-center justify-center">
          <Icon
            name="MessageSquareMore"
            className="text-neutral-500/60 size-8"
          />
        </span>
        <h1 className="text-xl font-semibold text-center text-muted-foreground">
          No chat history yet
        </h1>
        <p className="text-center w-59 text-wrap text-xs text-neutral-500/50 font-semibold">
          Start a conversation with QuoteMatey to get your quote, ask questions
          or make changes to your job details.
        </p>
      </div>
      <div className="w-full flex bg-neutral-200/40 border border-neutral-500/10 rounded-md px-3 py-4 gap-4 text-neutral-500/85">
        <Icon name="Sparkle" className="size-4" />
        <div className="flex flex-col justify-center gap-2 font-semibold text-xs">
          <span>Try asking something like:</span>
          {promptSuggestion.map((each, i) => (
            <button
              onClick={() => promptSetter(each.fullPrompt)}
              key={i}
              className="hover:bg-neutral-500/5 cursor-pointer w-fit rounded-full flex items-center bg-white border-2 border-neutral-400/40 px-2 py-1"
            >
              {each.suggest}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
