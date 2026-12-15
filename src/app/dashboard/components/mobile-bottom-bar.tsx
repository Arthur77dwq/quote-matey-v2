'use client';

import {
  ChartNoAxesCombined,
  ClipboardList,
  MessageCircle,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

const QUOTES_BADGE_COUNT = '12';

const TAB_BASE_CLASS =
  'flex flex-col items-center justify-center gap-1 rounded-2xl py-2 px-2 transition-colors';
const TAB_ACTIVE_CLASS = 'bg-[#FFF0E8] text-[#FF5A1F]';
const TAB_INACTIVE_CLASS = 'text-[#6B7280] active:bg-[#F4F5F7]';

export function MobileBottomBar() {
  const pathname = usePathname();

  const isChatActive = pathname === '/dashboard/chat';
  const isQuotesActive = pathname === '/dashboard/quotes';
  const isTemplatesActive = pathname === '/dashboard/templates';
  const isSettingsActive = pathname === '/dashboard/settings';

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#E8EAED] bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-2px_12px_rgba(16,24,40,0.06)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 items-center gap-1.5">
        {/* Chat */}
        <Link
          href="/dashboard/chat"
          className={cn(
            TAB_BASE_CLASS,
            isChatActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS,
          )}
        >
          <MessageCircle className="size-[22px] stroke-[1.85]" />
          <span className="text-[11px] font-medium leading-none">Chat</span>
        </Link>

        {/* Quotes */}
        <Link
          href="/dashboard/quotes"
          className={cn(
            TAB_BASE_CLASS,
            isQuotesActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS,
          )}
        >
          <span className="relative inline-flex items-center justify-center">
            <ChartNoAxesCombined className="size-[22px] stroke-[1.85]" />
            <span className="absolute -top-1.5 -right-3 flex h-[17px] min-w-[20px] items-center justify-center rounded-full bg-[#FFF0E8] px-1 text-[10px] font-bold leading-none text-[#FF5A1F]">
              {QUOTES_BADGE_COUNT}
            </span>
          </span>
          <span className="text-[11px] font-medium leading-none">Quotes</span>
        </Link>

        {/* Templates */}
        <Link
          href="/dashboard/templates"
          className={cn(
            TAB_BASE_CLASS,
            isTemplatesActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS,
          )}
        >
          <ClipboardList className="size-[22px] stroke-[1.85]" />
          <span className="text-[11px] font-medium leading-none">
            Templates
          </span>
        </Link>

        {/* Settings */}
        <Link
          href="/dashboard/settings"
          className={cn(
            TAB_BASE_CLASS,
            isSettingsActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS,
          )}
        >
          <Settings className="size-[22px] stroke-[1.85]" />
          <span className="text-[11px] font-medium leading-none">Settings</span>
        </Link>
      </div>
    </nav>
  );
}
