import Link from 'next/link';

import { cn } from '@/lib/utils';

import { TabsTrigger } from '../ui/tabs';

export function TabNavigation({
  className,
  link,
  tabSupport = true,
}: {
  className?: string;
  link: {
    id: string;
    active: boolean;
    name: string;
    value: string;
    linkTo: string;
  }[];
  tabSupport?: boolean;
}) {
  return (
    <div className={cn('max-w-fit h-full flex gap-2', className)}>
      {link.map((each, i) => {
        if (!tabSupport) {
          return (
            <Link
              href={each.linkTo || '#'}
              key={i}
              className="cursor-pointer h-full min-w-fit flex items-center justify-center px-2 data-[state=active]:font-semibold border-b-3 data-[state=active]:shadow-none data-[state=active]:text-[#FF814C] data-[state=active]:border-b-[#FF814C] rounded-none hover:text-[#FF814C] transition-all ease-linear"
            >
              {each.name}
            </Link>
          );
        }
        return (
          <TabsTrigger
            key={i}
            value={each.value}
            className="cursor-pointer h-full min-w-fit flex items-center justify-center px-2 data-[state=active]:font-semibold border-b-3 data-[state=active]:shadow-none data-[state=active]:text-[#FF814C] data-[state=active]:border-b-[#FF814C] rounded-none hover:text-[#FF814C] transition-all ease-linear"
          >
            {each.name}
          </TabsTrigger>
        );
      })}
    </div>
  );
}
