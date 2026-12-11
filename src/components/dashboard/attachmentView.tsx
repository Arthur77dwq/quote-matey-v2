import { JOBDETAILS } from '@/types/dashboard';

import { Icon } from '../icon';

export function AttachementView({ job }: { job: JOBDETAILS }) {
  const media = [...job.media.images, ...job.media.videos, ...job.media.audio];
  if (!media.length) {
    return (
      <div className="flex h-full w-full min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-neutral-700/50">
        <div className="flex size-12 items-center justify-center rounded-xl bg-neutral-200/60">
          <Icon name="Images" className="size-6 text-neutral-300" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-neutral-300">No media files</p>
          <p className="mt-1 text-xs text-neutral-500">
            Images, videos and audio will appear here.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="h-full w-full overflow-y-auto p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {media.map((file) => {
          const mediaType = file.type.split('/')[0];

          return (
            <button
              key={file.id}
              type="button"
              className="group relative min-w-0 overflow-hidden rounded-xl border border-neutral-700/50 bg-neutral-900/40 text-left transition-all duration-200 hover:border-neutral-500/70 hover:bg-neutral-800/60"
              onClick={() => {
                // Open media preview here
              }}
            >
              <div className="relative aspect-square overflow-hidden bg-neutral-800/70">
                {mediaType === 'image' && (
                  <img
                    src={file.url}
                    alt={file.name}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}

                {mediaType === 'video' && (
                  <>
                    <video
                      src={file.url}
                      poster={
                        'thumbnailUrl' in file ? file.thumbnailUrl : undefined
                      }
                      muted
                      preload="metadata"
                      className="size-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <span className="flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-transform group-hover:scale-110">
                        <Icon name="Play" className="size-5" />
                      </span>
                    </div>
                  </>
                )}

                {mediaType === 'audio' && (
                  <div className="flex size-full flex-col items-center justify-center gap-3 bg-linear-to-br from-violet-500/10 to-neutral-900">
                    <div className="flex size-14 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/10">
                      <Icon
                        name="AudioLines"
                        className="size-7 text-violet-400"
                      />
                    </div>
                    <div className="flex h-5 items-center gap-1">
                      {[3, 5, 8, 4, 7, 3, 6, 4, 8, 3].map((height, i) => (
                        <span
                          key={i}
                          className="w-1 rounded-full bg-violet-400/70"
                          style={{ height: `${height * 2}px` }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="absolute left-2 top-2">
                  <span className="rounded-md border border-white/10 bg-black/50 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-white backdrop-blur-md">
                    {mediaType}
                  </span>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-2 p-3">
                <Icon
                  name={
                    mediaType === 'image'
                      ? 'FileImage'
                      : mediaType === 'video'
                        ? 'Clapperboard'
                        : 'FileAudio'
                  }
                  className="size-4 shrink-0 text-neutral-400"
                />
                <span className="truncate text-xs font-medium text-neutral-300">
                  {file.name}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
