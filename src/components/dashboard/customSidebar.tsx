import { cn } from '@/lib/utils';

import { Icon } from '../icon';
import { SidebarTrigger, useSidebar } from '../ui/sidebar';

export function CustomSideBarTrigger({ className }: { className?: string }) {
  const sidebar = useSidebar();
  return (
    <div
      className={cn(
        'px-1 flex items-center justify-center h-full',
        sidebar.open && 'bg-neutral-300/10 ',
        className,
      )}
    >
      <SidebarTrigger
        className={cn(
          'rounded-full w-fit py-6 px-px bg-white shadow-sm cursor-pointer',
          'border border-neutral-500/20',
        )}
      >
        <Icon
          name="ChevronLeft"
          className="text-neutral-500"
          strokeWidth={2.5}
        />
      </SidebarTrigger>
    </div>
  );
}
