import { JobStatus } from '@prisma/client';

import { cn } from '@/lib/utils';

import { Badge } from '../ui/badge';

export function Status({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  const variants = {
    DRAFT: 'bg-[#62AC6F]/10 text-[#62AC6F]',
    SENT: 'bg-[#3B82F6]/10 text-[#3B82F6]',
    APPROVED: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
    ACCEPTED: 'bg-[#16A34A]/10 text-[#16A34A]',
  } satisfies Record<JobStatus, string>;
  const variant = variants[status];

  return (
    <Badge
      className={cn(
        'rounded-full shadow-xs font-semibold text-xs',
        variant,
        className,
      )}
    >
      {status}
    </Badge>
  );
}
