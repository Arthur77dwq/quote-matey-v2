import { Dispatch, SetStateAction } from 'react';

import { JOBDETAILS } from '@/types/dashboard';

export function JobDescription({
  job,
  setTab,
}: {
  job: JOBDETAILS;
  setTab: Dispatch<SetStateAction<{ current: string } | null>>;
}) {
  const media = [...job.media.images, ...job.media.videos, ...job.media.audio];
  return (
    <div className="w-full px-4 space-y-5 text-neutral-800 overflow-scroll">
      {/* Job summary */}
      <section className="rounded-2xl bg-neutral-300/30 p-5">
        <p className="text-sm font-medium text-neutral-500">Job summary</p>

        <h2 className="mt-2 text-lg font-semibold tracking-tight">
          {job.title}
        </h2>

        <p className="mt-2 text-base leading-relaxed text-neutral-500">
          {job.description}
        </p>
      </section>

      {/* Scope and media */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1.8fr)_minmax(200px,1fr)]">
        {/* Scope */}
        <section className="rounded-2xl bg-neutral-300/30 p-5">
          <h3 className="mb-4 text-sm font-semibold text-neutral-500">Scope</h3>

          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-neutral-500">
                Work requested
              </p>
              <p className="mt-1 text-base leading-relaxed">{job.scope}</p>
            </div>

            {job.technicalDetails.map((detail, index) => (
              <div key={`${detail.title}-${index}`}>
                <p className="text-sm font-semibold text-neutral-500">
                  {detail.title}
                </p>
                <p className="mt-1 text-base leading-relaxed">
                  {detail.details}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Media */}
        <section className="rounded-2xl bg-neutral-300/30 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-neutral-500">Media</h3>

            {media.length > 0 && (
              <span className="text-xs text-neutral-400">
                {media.length} files
              </span>
            )}
          </div>

          {media.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {media.slice(0, 3).map((file) => {
                const mediaType = file.type.split('/')[0];

                return (
                  <div
                    key={file.id}
                    className="group relative aspect-4/3 overflow-hidden rounded-lg bg-neutral-200"
                  >
                    {mediaType === 'image' ? (
                      <img
                        src={file.url}
                        alt={file.name}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : mediaType === 'video' ? (
                      <div className="relative size-full">
                        {'thumbnailUrl' in file && file.thumbnailUrl ? (
                          <img
                            src={file.thumbnailUrl}
                            alt={file.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className="flex size-full items-center justify-center">
                            <span className="text-2xl">▶</span>
                          </div>
                        )}

                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <span className="flex size-9 items-center justify-center rounded-full bg-black/50 text-white">
                            ▶
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex size-full flex-col items-center justify-center gap-2 text-neutral-500">
                        <span className="text-2xl">♫</span>
                        <span className="text-xs">Audio</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {media.length > 3 && (
                <button
                  type="button"
                  onClick={() => {
                    setTab({ current: 'files' });
                  }}
                  className="cursor-pointer group flex aspect-4/3 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-neutral-300 bg-neutral-200/60 text-neutral-500 transition-colors hover:border-neutral-400 hover:bg-neutral-200"
                >
                  <span className="text-lg font-semibold">
                    +{media.length - 3}
                  </span>
                  <span className="text-xs font-medium">View all</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-neutral-300 text-sm text-neutral-400">
              No media attachments
            </div>
          )}
        </section>
      </div>

      {/* Analysis note */}
      <section className="rounded-2xl bg-neutral-300/30 p-5">
        <h3 className="text-sm font-semibold text-neutral-500">
          Analysis note
        </h3>

        <p className="mt-3 text-base leading-relaxed text-neutral-700">
          {job.analysisNote || 'No analysis note available.'}
        </p>
      </section>
    </div>
  );
}
