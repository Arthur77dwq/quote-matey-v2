import Link from 'next/link';
import { useState } from 'react';

import { cn, getTimeDifference } from '@/lib/utils';
import { Job } from '@/types/chat';

import { Icon } from '../icon';

export function RecentChats({
  data,
  suggestion,
  set,
  className,
}: {
  className?: string;
  data: Job[];
  suggestion: {
    suggest: string;
    fullPrompt: string;
  } | null;
  set: (x: string) => void;
}) {
  const [isFull, setIsFull] = useState(false);
  const visibleData = isFull ? data : data.slice(-5);

  return (
    <div
      className={cn(
        'lg:max-w-[60%] h-full w-full justify-self-center flex flex-col items-center justify-center gap-4 py-4 px-2',
        className,
      )}
    >
      {!isFull && (
        <div className="flex flex-col items-center gap-2">
          <span className="size-15 rounded-full flex justify-center items-center bg-neutral-300/10">
            <Icon
              name="MessagesSquare"
              className="text-neutral-300 size-6.5"
              strokeWidth={1.8}
            />
          </span>
          <h1 className="text-neutral-900 text-center text-[1.625rem] font-bold">
            What are we quoting today?
          </h1>
          <span className="text-neutral-300 text-[.875rem]">
            Start a new quote below, or pick up a recent one.
          </span>
          {suggestion && (
            <div className="flex justify-center items-center gap-2">
              <Icon
                name="Sparkles"
                className="text-neutral-400 size-4"
                strokeWidth={1.8}
              />
              <span
                className="cursor-pointer rounded-full p-2.5 text-neutral-400 text-xs bg-white border border-neutral-100"
                onClick={() => set(suggestion.fullPrompt)}
              >
                {suggestion.suggest}
              </span>
            </div>
          )}
        </div>
      )}

      {/* recent */}
      <div
        className={cn(
          'w-full flex flex-col items-start gap-2 overflow-hidden',
          isFull ? 'h-full' : 'h-[42%] lg:h-[47%]',
        )}
      >
        <div className="w-full h-fit flex flex-col justify-center gap-2">
          <div className="flex justify-between w-full">
            <div className="flex items-center gap-1">
              <Icon
                name="RotateCcwIcon"
                className="text-neutral-300 size-4.75"
                strokeWidth={1.8}
              />
              <span className="text-neutral-900 text-md">Recent</span>
            </div>
            <button
              onClick={() => setIsFull((prev) => !prev)}
              className="cursor-pointer text-[#FF5000] text-sm font-semibold flex items-center gap-1"
            >
              {!isFull && <span>View all</span>}
              <Icon
                name={isFull ? 'X' : 'ArrowRight'}
                className="size-4"
                strokeWidth={2}
              />
            </button>
          </div>
          <p className="text-xs text-neutral-300">
            Continue the conversation to review or update a quote. Illustrative
            quotes shown for this preview.
          </p>
        </div>
        <div
          className={cn(
            'w-full flex items-start justify-center',
            isFull ? 'h-full overflow-y-scroll' : 'h-fit overflow-hidden',
          )}
        >
          <div className="w-full h-auto flex flex-col-reverse gap-2">
            {visibleData.map((job: Job) => (
              <div
                key={job.jobId}
                className="bg-white shadow-2xs px-4 h-22.75 border border-neutral-300/30 rounded-[0.75rem] w-full flex items-center justify-between"
              >
                <div className="w-1/2 flex items-center gap-2">
                  <span className="size-11.5 bg-neutral-300/15 rounded-[.625rem] flex items-center justify-center">
                    <Icon
                      name="FileText"
                      className="text-neutral-500 size-[1.09rem]"
                      strokeWidth={1.8}
                    />
                  </span>
                  <div className="w-full overflow-hidden flex flex-col justify-center gap-1">
                    <p className="font-bold text-neutral-800 text-body-xs">
                      {job.title}
                    </p>
                    <p className="text-nowrap text-neutral-300 text-sm">
                      {job.description}
                    </p>
                  </div>
                </div>

                <div className="w-fit flex items-center gap-5">
                  <div className="flex flex-col justify-center text-xs gap-2">
                    <span
                      className={cn(
                        'w-fit flex items-center justify-center py-1 px-2.25 rounded-[.375rem] font-semibold',
                        job.status === 'DRAFT'
                          ? 'bg-neutral-400/15 text-neutral-500/80'
                          : 'text-green-800 bg-green-300/50',
                      )}
                    >
                      {String(job.status).toLowerCase()}
                    </span>
                    <span className="text-neutral-500 font-normal">
                      Quote generated
                    </span>
                  </div>
                  <div className="w-fit flex flex-col items-center justify-center gap-2">
                    <span className="text-neutral-500/80 font-normal text-xs">
                      {getTimeDifference(job.updatedAt)}
                    </span>
                    <Link
                      href={`/dashboard/chat/${job.jobId}`}
                      className="hover:underline text-[#FF5000] font-semibold flex items-center justify-center"
                    >
                      <span className="text-sm">Continue</span>
                      <span>
                        <Icon
                          name="ArrowRight"
                          className="size-4"
                          strokeWidth={2}
                        />
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
