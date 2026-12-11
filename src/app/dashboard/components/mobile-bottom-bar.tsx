'use client';

import {
  ChartNoAxesColumn,
  ChartNoAxesCombined,
  ClipboardList,
  CreditCard,
  HelpCircle,
  Menu,
  MessageCircle,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { cn } from '@/lib/utils';

const QUOTES_BADGE_COUNT = '12';

const MENU_ROUTES = [
  {
    href: '/dashboard/settings',
    label: 'Settings',
    icon: Settings,
  },
  {
    href: '/dashboard/plan',
    label: 'Plan',
    icon: CreditCard,
  },
  {
    href: '/dashboard/analytics',
    label: 'Analytics',
    icon: ChartNoAxesColumn,
    badge: 'Admin',
  },
] as const;

const MENU_ROUTE_PATHS = new Set<string>(MENU_ROUTES.map((r) => r.href));

const TAB_BASE_CLASS =
  'flex flex-col items-center justify-center gap-1 rounded-2xl py-2 px-2 transition-colors';
const TAB_ACTIVE_CLASS = 'bg-[#FFF0E8] text-[#FF5A1F]';
const TAB_INACTIVE_CLASS = 'text-[#6B7280] active:bg-[#F4F5F7]';

export function MobileBottomBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isChatActive = !menuOpen && pathname === '/dashboard/chat';
  const isQuotesActive = !menuOpen && pathname === '/dashboard/quotes';
  const isTemplatesActive = !menuOpen && pathname === '/dashboard/templates';
  const isMenuActive = menuOpen || MENU_ROUTE_PATHS.has(pathname);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* Backdrop + Slide-up Menu Sheet (mobile only) */}
      {menuOpen && (
        <div className="md:hidden">
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px]"
          />

          <div
            role="dialog"
            aria-label="Dashboard menu"
            className="fixed bottom-[82px] inset-x-3 z-50 rounded-2xl border border-[#E8EAED] bg-white p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F2F5]">
              <span className="text-sm font-bold text-[#1E2024]">Menu</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={closeMenu}
                className="flex size-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F4F5F7]"
              >
                <X className="size-4" />
              </button>
            </div>

            <Link
              href="/dashboard/chat"
              onClick={closeMenu}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] text-xs font-semibold text-white shadow-xs active:scale-[0.99] transition"
            >
              <Sparkles className="size-4" />
              <span>New Quote</span>
            </Link>

            <nav className="mt-3 space-y-1">
              {MENU_ROUTES.map((item) => {
                const IconComp = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className={cn(
                      'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                      active
                        ? 'bg-[#FFF0E8] text-[#FF5A1F]'
                        : 'text-[#1E2024] hover:bg-[#FAFBFD]',
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <IconComp className="size-4.5" />
                      <span>{item.label}</span>
                    </span>
                    {'badge' in item && item.badge && (
                      <span className="rounded-full bg-[#F3EEFE] px-2 py-0.5 text-[0.6875rem] font-semibold text-[#8B6BF6]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-3 pt-3 border-t border-[#F0F2F5] flex items-center justify-between gap-2 text-xs">
              <Link
                href="/dashboard/plan"
                onClick={closeMenu}
                className="font-semibold text-[#FF5A1F] hover:underline"
              >
                Free Plan · Upgrade
              </Link>
              <Link
                href="/contact"
                onClick={closeMenu}
                className="inline-flex items-center gap-1 text-[#6B7280] hover:text-[#1E2024]"
              >
                <HelpCircle className="size-3.5" />
                <span>Need help?</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (mobile only) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[#E8EAED] bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-2px_12px_rgba(16,24,40,0.06)]"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 items-center gap-1.5">
          {/* Chat */}
          <Link
            href="/dashboard/chat"
            onClick={closeMenu}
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
            onClick={closeMenu}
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
            onClick={closeMenu}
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

          {/* Menu */}
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-label="Open menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={cn(
              TAB_BASE_CLASS,
              'cursor-pointer',
              isMenuActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS,
            )}
          >
            <Menu className="size-[22px] stroke-[2]" />
            <span className="text-[11px] font-medium leading-none">Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
