import { JobStatus, QuoteStatus } from '@prisma/client';

import { cn } from '@/lib/utils';

import { Badge } from '../ui/badge';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

export const variants = {
  DRAFT: 'bg-[#62AC6F]/10 text-[#62AC6F]',
  READY: 'bg-[#F59E0B]/10 text-[#F59E0B]',
  SENT: 'bg-[#3B82F6]/10 text-[#3B82F6]',
  VIEWED: 'bg-[#06B6D4]/10 text-[#06B6D4]',
  APPROVED: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
  ACCEPTED: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
  REJECTED: 'bg-[#EF4444]/10 text-[#EF4444]',
  EXPIRED: 'bg-[#6B7280]/10 text-[#6B7280]',
} satisfies Record<QuoteStatus | JobStatus, string>;

export function Status({
  status,
  className,
}: {
  status: QuoteStatus | JobStatus;
  className?: string;
}) {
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

export function StatusSelector({
  options,
  quote,
  onChange,
  className,
}: {
  onChange: (value: string) => void;
  className?: string;
  quote: { status: QuoteStatus };
  options: { label: string; value: string }[];
}) {
  return (
    <Select onValueChange={onChange} value={quote.status}>
      <SelectTrigger
        className={cn(
          'cursor-pointer w-fit border-none',
          variants[quote.status],
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="bg-white">
        <SelectGroup>
          {options.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
