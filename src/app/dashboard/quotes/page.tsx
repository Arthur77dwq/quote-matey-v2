'use client';

import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Ellipsis,
  FileDown,
  FileText,
  History,
  ListFilter,
  Loader2,
  Package,
  Pencil,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Api } from '@/lib/api';
import {
  ParsedQuoteSections,
  parseQuoteSections,
  serializeQuoteSections,
} from '@/lib/quote/parser';
import { cn } from '@/lib/utils';

type ApiQuoteStatus =
  | 'DRAFT'
  | 'READY'
  | 'SENT'
  | 'VIEWED'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED';

interface ApiQuoteHealth {
  scopeDefined: boolean | null;
  labourEstimated: boolean | null;
  materialsAdded: boolean | null;
  pricingSet: boolean | null;
  customerMessage: boolean | null;
}

interface ApiQuoteVersion {
  versionId: string;
  quoteId: string;
  version: string;
  versionNumber: number;
  title: string;
  details: string;
  createdAt: string;
  health?: ApiQuoteHealth | null;
}

interface ApiQuoteActivity {
  activityId: string;
  versionId: string;
  title: string;
  description: string | null;
  initiator: 'AI' | 'USER';
  icon: string;
  occurredAt: string;
}

interface ApiQuoteListItem {
  quoteId: string;
  jobId: string;
  status: ApiQuoteStatus;
  currentVersionId: string | null;
  createdAt: string;
  updatedAt: string;
  job?: {
    jobId: string;
    title: string;
    status: string;
  };
  currentVersion?: ApiQuoteVersion | null;
  _count?: {
    versions: number;
    activities: number;
  };
}

interface ApiQuoteDetail extends ApiQuoteListItem {
  versions: ApiQuoteVersion[];
  activities: ApiQuoteActivity[];
}

type FilterTab = 'ALL' | 'DRAFT' | 'SENT' | 'ACCEPTED' | 'OPEN' | 'ARCHIVED';
type DetailTab = 'summary' | 'versions' | 'activity' | 'details';
type SortOrder = 'newest' | 'oldest';

const FILTER_TABS: { key: FilterTab; label: string; showCount: boolean }[] = [
  { key: 'ALL', label: 'All Quotes', showCount: true },
  { key: 'DRAFT', label: 'Draft', showCount: true },
  { key: 'SENT', label: 'Sent', showCount: true },
  { key: 'ACCEPTED', label: 'Accepted', showCount: true },
  { key: 'OPEN', label: 'Open', showCount: true },
  { key: 'ARCHIVED', label: 'Archived', showCount: false },
];

const STATUS_BADGE_MAP: Record<
  ApiQuoteStatus,
  { label: string; className: string }
> = {
  DRAFT: { label: 'Draft', className: 'bg-[#E7F8EB] text-[#39A958]' },
  READY: { label: 'Open', className: 'bg-[#FFF1DE] text-[#F29A2E]' },
  SENT: { label: 'Sent', className: 'bg-[#EAF1FF] text-[#3978DC]' },
  VIEWED: { label: 'Open', className: 'bg-[#FFF1DE] text-[#F29A2E]' },
  APPROVED: { label: 'Accepted', className: 'bg-[#E4F7E8] text-[#27A34D]' },
  REJECTED: { label: 'Archived', className: 'bg-[#F0F2F5] text-[#68717D]' },
  EXPIRED: { label: 'Archived', className: 'bg-[#F0F2F5] text-[#68717D]' },
};

const FIELD_CLASS =
  'w-full rounded-lg border border-[#DFE3E8] bg-white px-2.5 py-1.5 text-xs text-[#20242A] outline-none focus:border-[#FF4F12]';

function matchesTab(status: ApiQuoteStatus, tab: FilterTab): boolean {
  switch (tab) {
    case 'ALL':
      return true;
    case 'DRAFT':
      return status === 'DRAFT';
    case 'SENT':
      return status === 'SENT';
    case 'ACCEPTED':
      return status === 'APPROVED';
    case 'OPEN':
      return status === 'READY' || status === 'VIEWED';
    case 'ARCHIVED':
      return status === 'REJECTED' || status === 'EXPIRED';
  }
}

function formatRelativeDay(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
}

function formatTimeOnly(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-AU', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function QuoteDocEmptyIcon() {
  return (
    <svg
      width="44"
      height="52"
      viewBox="0 0 44 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="text-[#64748B]"
    >
      <path
        d="M8 2.5H28.2L41.5 15.8V44C41.5 47.0376 39.0376 49.5 36 49.5H8C4.96243 49.5 2.5 47.0376 2.5 44V8C2.5 4.96243 4.96243 2.5 8 2.5Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M28 2.5V14C28 15.1046 28.8954 16 30 16H41.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <text
        x="10.5"
        y="24"
        fill="currentColor"
        fontSize="16"
        fontWeight="700"
        fontFamily="Georgia, serif"
      >
        “
      </text>
      <line
        x1="12"
        y1="32"
        x2="32"
        y2="32"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1="12"
        y1="39"
        x2="26"
        y2="39"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StatusBadge({ status }: { status: ApiQuoteStatus }) {
  const meta = STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.DRAFT;
  return (
    <span
      className={cn(
        'inline-flex min-w-14 items-center justify-center rounded-md px-2.5 py-0.5 text-[0.6875rem] font-semibold',
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function SectionHeading({
  number,
  title,
  onEdit,
  rightText,
}: {
  number: number;
  title: string;
  onEdit?: () => void;
  rightText?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 mb-2">
      <div className="flex items-center gap-2">
        <span className="flex size-4.5 shrink-0 items-center justify-center rounded-sm bg-[#4E5661] text-[0.625rem] font-bold text-white">
          {number}
        </span>
        <h3 className="text-xs font-bold text-[#1E2024]">{title}</h3>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${title}`}
            className="text-[#9AA1A9] hover:text-[#FF4F12] transition-colors cursor-pointer"
          >
            <Pencil className="size-3" />
          </button>
        )}
      </div>
      {rightText && (
        <span className="text-[0.6875rem] font-semibold text-[#27A34D]">
          {rightText}
        </span>
      )}
    </div>
  );
}

function QuoteHealthCard({ health }: { health?: ApiQuoteHealth | null }) {
  const items = [
    { label: 'Scope defined', ok: health?.scopeDefined ?? false },
    { label: 'Labour estimated', ok: health?.labourEstimated ?? false },
    { label: 'Materials added', ok: health?.materialsAdded ?? false },
    { label: 'Pricing set', ok: health?.pricingSet ?? false },
    { label: 'Customer message', ok: health?.customerMessage ?? false },
  ];
  const passed = items.filter((item) => item.ok).length;
  const pct = Math.round((passed / items.length) * 100);

  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white p-3.5">
      <h3 className="text-xs font-bold text-[#1E2024] mb-2.5">Quote Health</h3>
      <div className="space-y-1.5">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2 text-[0.6875rem]"
          >
            <span className="flex items-center gap-1.5 text-[#4E5661]">
              <CheckCircle2
                className={cn(
                  'size-3.5 shrink-0',
                  item.ok ? 'text-[#27A34D]' : 'text-[#CBD2D9]',
                )}
              />
              <span>{item.label}</span>
            </span>
            <CheckCircle2
              className={cn(
                'size-3.5 shrink-0',
                item.ok ? 'text-[#27A34D]' : 'text-[#E5E7EB]',
              )}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 pt-2.5 border-t border-[#F0F2F5]">
        <p className="text-center text-[0.6875rem] font-bold text-[#1E2024] mb-1.5">
          {pct}% Complete
        </p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0F2F5]">
          <div
            className="h-full rounded-full bg-[#27A34D] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<ApiQuoteListItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiQuoteDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [detailTab, setDetailTab] = useState<DetailTab>('summary');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [desktopDetailOpen, setDesktopDetailOpen] = useState(true);
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editSections, setEditSections] = useState<ParsedQuoteSections | null>(
    null,
  );
  const [changeNote, setChangeNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const reloadQuotes = useCallback(async (preserveSelection = true) => {
    setLoadingList(true);
    try {
      const res = await Api('/api/quotes');
      const data = (await res.json()) as { quotes: ApiQuoteListItem[] };
      const list = data.quotes ?? [];
      setQuotes(list);
      setSelectedQuoteId((prev) => {
        if (preserveSelection && prev && list.some((q) => q.quoteId === prev)) {
          return prev;
        }
        return list[0]?.quoteId ?? null;
      });
    } catch {
      toast.error('Failed to load quotes.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const reloadQuoteDetail = useCallback(async (quoteId: string) => {
    setLoadingDetail(true);
    setIsEditing(false);
    try {
      const res = await Api(`/api/quotes/${quoteId}`);
      const data = (await res.json()) as { quote: ApiQuoteDetail };
      setDetail(data.quote);
    } catch {
      toast.error('Failed to load quote details.');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await Api('/api/quotes');
        const data = (await res.json()) as { quotes: ApiQuoteListItem[] };
        if (cancelled) return;
        const list = data.quotes ?? [];
        setQuotes(list);
        setSelectedQuoteId(list[0]?.quoteId ?? null);
      } catch {
        if (!cancelled) toast.error('Failed to load quotes.');
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedQuoteId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await Api(`/api/quotes/${selectedQuoteId}`);
        const data = (await res.json()) as { quote: ApiQuoteDetail };
        if (!cancelled) {
          setDetail(data.quote);
          setIsEditing(false);
          setDetailTab('summary');
        }
      } catch {
        if (!cancelled) toast.error('Failed to load quote details.');
      } finally {
        if (!cancelled) setLoadingDetail(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedQuoteId]);

  const filteredQuotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = quotes.filter((q) => {
      if (!matchesTab(q.status, activeTab)) return false;
      if (statusFilter !== 'ALL' && q.status !== statusFilter) return false;
      if (!query) return true;
      const title = q.currentVersion?.title ?? q.job?.title ?? '';
      return (
        title.toLowerCase().includes(query) ||
        q.jobId.toLowerCase().includes(query) ||
        q.quoteId.toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      const diff =
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [quotes, activeTab, statusFilter, searchQuery, sortOrder]);

  const parsedCurrent = useMemo(() => {
    if (!detail?.currentVersion?.details) return null;
    return parseQuoteSections(detail.currentVersion.details);
  }, [detail]);

  const handleStartEdit = () => {
    if (!detail?.currentVersion || !parsedCurrent) return;
    setEditTitle(detail.currentVersion.title);
    setEditSections({
      ...parsedCurrent,
      materials: [...parsedCurrent.materials],
    });
    setChangeNote('');
    setDetailTab('summary');
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!detail || !editSections) return;
    setSaving(true);
    try {
      const markdown = serializeQuoteSections(editSections);
      await Api(`/api/quotes/${detail.quoteId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle,
          details: markdown,
          changeNote: changeNote || 'Updated quote sections.',
        }),
      });
      toast.success('New quote version saved.');
      setIsEditing(false);
      await Promise.all([
        reloadQuotes(true),
        reloadQuoteDetail(detail.quoteId),
      ]);
    } catch {
      toast.error('Failed to save quote changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (
    targetId: string,
    newStatus: ApiQuoteStatus,
  ) => {
    const targetQuote =
      detail?.quoteId === targetId
        ? detail
        : quotes.find((q) => q.quoteId === targetId);
    if (!targetQuote?.currentVersion) return;

    setSaving(true);
    try {
      await Api(`/api/quotes/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: targetQuote.currentVersion.title,
          details: targetQuote.currentVersion.details,
          changeNote: `Status changed to ${STATUS_BADGE_MAP[newStatus].label}.`,
          status: newStatus,
        }),
      });
      toast.success(`Quote marked as ${STATUS_BADGE_MAP[newStatus].label}.`);
      setRowMenuId(null);
      await Promise.all([
        reloadQuotes(true),
        selectedQuoteId === targetId
          ? reloadQuoteDetail(targetId)
          : Promise.resolve(),
      ]);
    } catch {
      toast.error('Failed to update quote status.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (targetVersionId: string) => {
    if (!detail) return;
    setRestoringId(targetVersionId);
    try {
      await Api(`/api/quotes/${detail.quoteId}/restore`, {
        method: 'POST',
        body: JSON.stringify({ targetVersionId }),
      });
      toast.success('Version restored as latest revision.');
      await Promise.all([
        reloadQuotes(true),
        reloadQuoteDetail(detail.quoteId),
      ]);
    } catch {
      toast.error('Failed to restore version.');
    } finally {
      setRestoringId(null);
    }
  };

  const handleDeleteQuote = async (targetId: string) => {
    setSaving(true);
    try {
      await Api(`/api/quotes/${targetId}`, { method: 'DELETE' });
      window.dispatchEvent(new Event('quotes-updated'));
      toast.success('Quote deleted.');
      setRowMenuId(null);
      setMoreMenuOpen(false);
      if (selectedQuoteId === targetId) {
        setMobileShowDetail(false);
        setDesktopDetailOpen(false);
        setDetail(null);
      }
      await reloadQuotes(false);
    } catch {
      toast.error('Failed to delete quote.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyQuote = async () => {
    if (!detail?.currentVersion?.details) return;
    await navigator.clipboard.writeText(detail.currentVersion.details);
    toast.success('Quote copied to clipboard.');
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleSelectQuote = (quoteId: string) => {
    if (quoteId !== selectedQuoteId) {
      setLoadingDetail(true);
      setSelectedQuoteId(quoteId);
    }
    setRowMenuId(null);
    setMobileShowDetail(true);
    setDesktopDetailOpen(true);
  };

  const handleBackToQuotes = () => {
    setMobileShowDetail(false);
    setDesktopDetailOpen(false);
  };

  return (
    <div className="flex h-full w-full bg-[#FAFBFD] overflow-hidden">
      {/* LEFT PANE: Tabs + Filters + Quote List / Empty State */}
      <aside
        className={cn(
          'flex h-full shrink-0 flex-col border-r border-[#E8EAED] bg-white overflow-hidden transition-all',
          mobileShowDetail ? 'hidden' : 'flex w-full',
          desktopDetailOpen
            ? 'lg:flex lg:w-[50%] xl:w-[52%]'
            : 'lg:flex lg:w-full lg:border-r-0',
        )}
      >
        {/* Underline Tabs */}
        <div className="shrink-0 border-b border-[#E8EAED] px-4 sm:px-5 pt-3">
          <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto overflow-y-hidden scrollbar-none">
            {FILTER_TABS.map((tab) => {
              const count = quotes.filter((q) =>
                matchesTab(q.status, tab.key),
              ).length;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'relative inline-flex shrink-0 items-center gap-1.5 pb-3 text-xs font-semibold transition-colors cursor-pointer border-b-2 -mb-px',
                    active
                      ? 'border-[#FF4F12] text-[#FF4F12]'
                      : 'border-transparent text-[#68717D] hover:text-[#1E2024]',
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.showCount && (
                    <span
                      className={cn(
                        'inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1.5 text-[0.625rem] font-bold',
                        active
                          ? 'bg-[#FFF0E8] text-[#FF4F12]'
                          : 'bg-[#F0F2F5] text-[#68717D]',
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="shrink-0 px-4 sm:px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[140px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#9AA1A9]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quotes..."
                className="h-8.5 w-full rounded-lg border border-[#E8EAED] bg-[#FAFBFD] pl-8 pr-3 text-xs text-[#1E2024] placeholder:text-[#9AA1A9] outline-none focus:border-[#FF4F12] focus:bg-white"
              />
            </div>

            <div className="relative inline-flex items-center">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8.5 appearance-none rounded-lg border border-[#E8EAED] bg-white pl-2.5 pr-6.5 text-xs font-medium text-[#68717D] outline-none focus:border-[#FF4F12] cursor-pointer"
              >
                <option value="ALL">All Status</option>
                <option value="DRAFT">Draft</option>
                <option value="SENT">Sent</option>
                <option value="APPROVED">Accepted</option>
                <option value="READY">Open</option>
                <option value="REJECTED">Archived</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 size-3 text-[#818995]" />
            </div>

            <div className="relative hidden sm:inline-flex items-center">
              <select
                aria-label="Filter by type"
                defaultValue="ALL"
                className="h-8.5 appearance-none rounded-lg border border-[#E8EAED] bg-white pl-2.5 pr-6.5 text-xs font-medium text-[#68717D] outline-none focus:border-[#FF4F12] cursor-pointer"
              >
                <option value="ALL">All Types</option>
                <option value="PLUMBING">Plumbing</option>
                <option value="ELECTRICAL">Electrical</option>
                <option value="CARPENTRY">Carpentry</option>
                <option value="GENERAL">General</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 size-3 text-[#818995]" />
            </div>

            <div className="relative inline-flex items-center">
              <select
                aria-label="Sort by date"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="h-8.5 appearance-none rounded-lg border border-[#E8EAED] bg-white pl-2.5 pr-6.5 text-xs font-medium text-[#68717D] outline-none focus:border-[#FF4F12] cursor-pointer"
              >
                <option value="newest">Date: Newest</option>
                <option value="oldest">Date: Oldest</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 size-3 text-[#818995]" />
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTab('ALL');
                setStatusFilter('ALL');
                setSearchQuery('');
                setSortOrder('newest');
              }}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[#E8EAED] bg-white px-2.5 text-xs font-medium text-[#68717D] hover:bg-[#FAFBFD] hover:text-[#1E2024] transition-colors cursor-pointer"
            >
              <ListFilter className="size-3.5" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Quotes List or Empty State */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 sm:px-5 pb-4">
          {loadingList ? (
            <div className="flex h-full items-center justify-center gap-2 text-xs text-[#68717D]">
              <Loader2 className="size-4 animate-spin text-[#FF4F12]" />
              <span>Loading quotes...</span>
            </div>
          ) : filteredQuotes.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <QuoteDocEmptyIcon />
              <h3 className="mt-4 text-base font-bold text-[#1E2024]">
                No quotes yet
              </h3>
              <p className="mt-1.5 text-xs text-[#68717D]">
                Create your first professional quote with QuoteMatey.
              </p>
              <Link
                href="/dashboard/chat"
                className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#FF4F12] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#E5450E] transition-colors"
              >
                <Sparkles className="size-3.5" />
                <span>Create your first quote</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredQuotes.map((q) => {
                const title =
                  q.currentVersion?.title ?? q.job?.title ?? 'Untitled Quote';
                const parsed = q.currentVersion?.details
                  ? parseQuoteSections(q.currentVersion.details)
                  : null;
                const isSelected = q.quoteId === selectedQuoteId;

                return (
                  <div
                    key={q.quoteId}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectQuote(q.quoteId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectQuote(q.quoteId);
                      }
                    }}
                    className={cn(
                      'relative flex items-center gap-3 rounded-xl border px-3 py-3 transition-all cursor-pointer outline-none',
                      isSelected
                        ? 'border-[#FFC4A8] bg-[#FFF8F4] shadow-2xs'
                        : 'border-[#F0F2F5] bg-white hover:border-[#E2E6EC] hover:bg-[#FAFBFD]',
                    )}
                  >
                    {/* Thumbnail */}
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F7] text-[#68717D]">
                      <FileText className="size-5" />
                    </div>

                    {/* Title & Job Meta */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs sm:text-[0.8125rem] font-bold text-[#1E2024]">
                        {title}
                      </p>
                      <p className="mt-0.5 text-[0.6875rem] text-[#818995]">
                        ID: J-{q.jobId.slice(-6).toUpperCase()}
                      </p>
                      <p className="text-[0.6875rem] text-[#68717D]">
                        {q.currentVersion?.version ?? 'v1'} ·{' '}
                        {q._count?.versions ?? 1} revision
                        {(q._count?.versions ?? 1) > 1 ? 's' : ''}
                      </p>
                    </div>

                    {/* Status Pill */}
                    <div className="hidden sm:block shrink-0">
                      <StatusBadge status={q.status} />
                    </div>

                    {/* Price & Labour */}
                    <div className="shrink-0 text-right">
                      <p className="text-xs sm:text-[0.8125rem] font-bold text-[#1E2024] tabular-nums">
                        {parsed?.priceRange ?? 'TBD'}
                      </p>
                      <p className="mt-0.5 max-w-[120px] truncate text-[0.6875rem] text-[#818995]">
                        {parsed?.labourEstimate ?? 'Estimate'}
                      </p>
                    </div>

                    {/* Date & Time */}
                    <div className="hidden md:block shrink-0 text-right w-16">
                      <p className="text-[0.6875rem] font-medium text-[#4E5661]">
                        {formatRelativeDay(q.updatedAt)}
                      </p>
                      <p className="mt-0.5 text-[0.625rem] text-[#818995]">
                        {formatTimeOnly(q.updatedAt)}
                      </p>
                    </div>

                    {/* Ellipsis Action Menu */}
                    <div
                      className="relative shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label="Quote actions"
                        onClick={() =>
                          setRowMenuId(
                            rowMenuId === q.quoteId ? null : q.quoteId,
                          )
                        }
                        className="flex size-7 items-center justify-center rounded-md text-[#818995] hover:bg-black/5 hover:text-[#1E2024] cursor-pointer"
                      >
                        <Ellipsis className="size-4" />
                      </button>

                      {rowMenuId === q.quoteId && (
                        <div className="absolute right-0 top-8 z-30 w-36 rounded-xl border border-[#E8EAED] bg-white p-1 shadow-lg text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(q.quoteId, 'SENT')
                            }
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#20242A] hover:bg-[#FAFBFD] cursor-pointer"
                          >
                            <Send className="size-3.5 text-[#3978DC]" />
                            <span>Mark as Sent</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuote(q.quoteId)}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {filteredQuotes.length > 0 && (
          <div className="shrink-0 border-t border-[#F0F2F5] px-5 py-2.5 flex items-center justify-between text-[0.6875rem] text-[#68717D]">
            <span>
              Showing 1 to {filteredQuotes.length} of {quotes.length} quotes
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled
                className="flex size-6 items-center justify-center rounded-md text-[#9AA1A9] disabled:opacity-40"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <span className="flex size-6 items-center justify-center rounded-md border border-[#FFC4A8] bg-[#FFF8F4] font-bold text-[#FF4F12]">
                1
              </span>
              <button
                type="button"
                disabled
                className="flex size-6 items-center justify-center rounded-md text-[#9AA1A9] disabled:opacity-40"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* RIGHT PANE: Quote Detail or Empty State Card */}
      <section
        className={cn(
          'min-w-0 flex-1 overflow-y-auto p-3 sm:p-4',
          mobileShowDetail ? 'block' : 'hidden',
          desktopDetailOpen ? 'lg:block' : 'lg:hidden',
        )}
      >
        {loadingDetail ? (
          <div className="flex h-full items-center justify-center gap-2 rounded-2xl border border-[#E8EAED] bg-white text-xs text-[#68717D]">
            <Loader2 className="size-4 animate-spin text-[#FF4F12]" />
            <span>Loading quote details...</span>
          </div>
        ) : !detail || !parsedCurrent ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-[#E8EAED] bg-white px-6 py-12 text-center">
            <QuoteDocEmptyIcon />
            <h3 className="mt-4 text-base font-bold text-[#1E2024]">
              Your quote details will appear here
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#68717D]">
              Create a quote from Chat to view its scope, pricing, customer
              message and more.
            </p>
            <Link
              href="/dashboard/chat"
              className="mt-5 inline-flex h-10 min-w-[140px] items-center justify-center rounded-lg bg-[#FF4F12] px-6 text-xs font-semibold text-white shadow-xs hover:bg-[#E5450E] transition-colors"
            >
              Go to Chat
            </Link>
          </div>
        ) : (
          <div className="flex flex-col rounded-2xl border border-[#E8EAED] bg-white shadow-2xs overflow-hidden">
            {/* TOP UTILITY BAR */}
            <div className="flex items-center justify-between gap-2 border-b border-[#F0F2F5] px-4 sm:px-5 py-2.5 text-xs">
              <button
                type="button"
                onClick={handleBackToQuotes}
                className="inline-flex items-center gap-1.5 text-[#68717D] hover:text-[#1E2024] font-medium cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back to quotes</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyQuote}
                  className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[#E8EAED] bg-white px-2.5 text-[0.6875rem] font-semibold text-[#4E5661] hover:bg-[#FAFBFD] cursor-pointer"
                >
                  <Copy className="size-3" />
                  <span>Copy</span>
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((prev) => !prev)}
                    className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-[#E8EAED] bg-white px-2.5 text-[0.6875rem] font-semibold text-[#4E5661] hover:bg-[#FAFBFD] cursor-pointer"
                  >
                    <Ellipsis className="size-3.5" />
                    <span>More</span>
                  </button>
                  {moreMenuOpen && (
                    <div className="absolute right-0 top-9 z-30 w-36 rounded-xl border border-[#E8EAED] bg-white p-1 shadow-lg text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          handleStartEdit();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#20242A] hover:bg-[#FAFBFD] cursor-pointer"
                      >
                        <Pencil className="size-3.5 text-[#68717D]" />
                        <span>Edit Quote</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuote(detail.quoteId)}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Delete Quote</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* QUOTE HEADER */}
            <div className="px-4 sm:px-5 pt-4 pb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className={cn(FIELD_CLASS, 'text-sm font-bold')}
                    />
                  ) : (
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-extrabold text-[#1E2024] leading-snug">
                        {detail.currentVersion?.title ?? detail.job?.title}
                      </h2>
                      <button
                        type="button"
                        aria-label="Edit quote title"
                        onClick={handleStartEdit}
                        className="shrink-0 text-[#9AA1A9] hover:text-[#FF4F12] cursor-pointer"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.6875rem] text-[#818995]">
                    <span>
                      Job ID: J-{detail.jobId.slice(-6).toUpperCase()}
                    </span>
                    <span>Created: {formatDateTime(detail.createdAt)}</span>
                    <span>Valid for 30 days</span>
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="relative shrink-0">
                  <select
                    aria-label="Quote status"
                    disabled={saving}
                    value={detail.status}
                    onChange={(e) =>
                      handleUpdateStatus(
                        detail.quoteId,
                        e.target.value as ApiQuoteStatus,
                      )
                    }
                    className={cn(
                      'h-7.5 appearance-none rounded-md pl-2.5 pr-6 text-[0.6875rem] font-semibold outline-none cursor-pointer',
                      STATUS_BADGE_MAP[detail.status]?.className ??
                        'bg-[#E7F8EB] text-[#39A958]',
                    )}
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="SENT">Sent</option>
                    <option value="APPROVED">Accepted</option>
                    <option value="READY">Open</option>
                    <option value="REJECTED">Archived</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 size-3 opacity-70" />
                </div>
              </div>

              {/* Save / Cancel Bar while editing */}
              {isEditing && (
                <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-xl bg-[#FFF8F4] border border-[#FFC4A8] p-2.5">
                  <input
                    type="text"
                    value={changeNote}
                    onChange={(e) => setChangeNote(e.target.value)}
                    placeholder="Optional change note (e.g. Adjusted labour hours)..."
                    className={cn(FIELD_CLASS, 'flex-1')}
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveEdit}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#FF4F12] px-3 text-xs font-semibold text-white hover:bg-[#E5450E] disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="size-3.5" />
                      <span>Save Version</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DFE3E8] bg-white px-2.5 text-xs font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer"
                    >
                      <X className="size-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 4 SUB-TABS: Summary | Versions | Activity | Details */}
              <div className="mt-4 flex items-center gap-5 border-b border-[#E8EAED]">
                {(
                  [
                    { key: 'summary', label: 'Summary' },
                    {
                      key: 'versions',
                      label: `Versions (${detail.versions.length})`,
                    },
                    { key: 'activity', label: 'Activity' },
                    { key: 'details', label: 'Details' },
                  ] as const
                ).map((tab) => {
                  const active = detailTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setDetailTab(tab.key)}
                      className={cn(
                        'pb-2.5 text-xs font-semibold transition-colors cursor-pointer border-b-2 -mb-px',
                        active
                          ? 'border-[#FF4F12] text-[#FF4F12]'
                          : 'border-transparent text-[#68717D] hover:text-[#1E2024]',
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SUB-TAB CONTENT */}
            <div className="p-4 sm:p-5">
              {detailTab === 'summary' && (
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_210px] gap-5 items-start">
                  {/* LEFT NUMBERED SECTIONS 1–5 */}
                  <div className="min-w-0 space-y-5">
                    {/* 1. Job Scope */}
                    <div>
                      <SectionHeading
                        number={1}
                        title="Job Scope"
                        onEdit={handleStartEdit}
                      />
                      {isEditing && editSections ? (
                        <textarea
                          rows={4}
                          value={editSections.jobScope}
                          onChange={(e) =>
                            setEditSections({
                              ...editSections,
                              jobScope: e.target.value,
                            })
                          }
                          className={FIELD_CLASS}
                        />
                      ) : (
                        <p className="text-xs leading-relaxed text-[#4E5661] whitespace-pre-wrap">
                          {parsedCurrent.jobScope}
                        </p>
                      )}
                    </div>

                    {/* 2. Labour Estimate */}
                    <div className="pt-3 border-t border-[#F2F4F7]">
                      <SectionHeading
                        number={2}
                        title="Labour Estimate"
                        onEdit={handleStartEdit}
                        rightText={
                          !isEditing ? parsedCurrent.labourEstimate : undefined
                        }
                      />
                      {isEditing && editSections ? (
                        <input
                          type="text"
                          value={editSections.labourEstimate}
                          onChange={(e) =>
                            setEditSections({
                              ...editSections,
                              labourEstimate: e.target.value,
                            })
                          }
                          className={FIELD_CLASS}
                        />
                      ) : (
                        <p className="text-xs text-[#4E5661]">
                          {parsedCurrent.labourEstimate}
                        </p>
                      )}
                    </div>

                    {/* 3. Materials */}
                    <div className="pt-3 border-t border-[#F2F4F7]">
                      <SectionHeading
                        number={3}
                        title="Materials"
                        onEdit={handleStartEdit}
                      />
                      {isEditing && editSections ? (
                        <textarea
                          rows={4}
                          value={editSections.materials.join('\n')}
                          onChange={(e) =>
                            setEditSections({
                              ...editSections,
                              materials: e.target.value
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder="One material per line"
                          className={FIELD_CLASS}
                        />
                      ) : parsedCurrent.materials.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-[#4E5661]">
                          {parsedCurrent.materials.map((mat, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Package className="size-3.5 shrink-0 text-[#818995] mt-0.5" />
                              <span>{mat}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#818995]">
                          No materials listed.
                        </p>
                      )}
                    </div>

                    {/* 4. Pricing Summary */}
                    <div className="pt-3 border-t border-[#F2F4F7]">
                      <SectionHeading
                        number={4}
                        title="Pricing Summary"
                        onEdit={handleStartEdit}
                      />
                      {isEditing && editSections ? (
                        <input
                          type="text"
                          value={editSections.priceRange}
                          onChange={(e) =>
                            setEditSections({
                              ...editSections,
                              priceRange: e.target.value,
                            })
                          }
                          className={cn(FIELD_CLASS, 'font-bold')}
                        />
                      ) : (
                        <div className="flex items-center justify-between pt-1 text-xs">
                          <span className="font-bold text-[#27A34D]">
                            Estimated Total (AUD)
                          </span>
                          <span className="text-sm font-extrabold text-[#27A34D] tabular-nums">
                            {parsedCurrent.priceRange}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 5. Customer Message */}
                    <div className="pt-3 border-t border-[#F2F4F7]">
                      <SectionHeading
                        number={5}
                        title="Customer Message"
                        onEdit={handleStartEdit}
                      />
                      {isEditing && editSections ? (
                        <textarea
                          rows={4}
                          value={editSections.customerMessage}
                          onChange={(e) =>
                            setEditSections({
                              ...editSections,
                              customerMessage: e.target.value,
                            })
                          }
                          className={FIELD_CLASS}
                        />
                      ) : (
                        <p className="text-xs leading-relaxed text-[#4E5661] whitespace-pre-wrap">
                          {parsedCurrent.customerMessage ||
                            'No customer message.'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* RIGHT RAIL: Actions + Quote Health + Job Details */}
                  <div className="space-y-3.5">
                    {/* Actions Card */}
                    <div className="rounded-xl border border-[#E8EAED] bg-white p-3.5 space-y-2">
                      <h3 className="text-xs font-bold text-[#1E2024] mb-1">
                        Actions
                      </h3>
                      <button
                        type="button"
                        onClick={handleExportPdf}
                        className="flex h-8.5 w-full items-center justify-center gap-1.5 rounded-lg bg-[#FF4F12] text-xs font-semibold text-white hover:bg-[#E5450E] transition-colors cursor-pointer"
                      >
                        <FileDown className="size-3.5" />
                        <span>Export PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyQuote}
                        className="flex h-8.5 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E8EAED] bg-white text-xs font-semibold text-[#4E5661] hover:bg-[#FAFBFD] transition-colors cursor-pointer"
                      >
                        <Copy className="size-3.5" />
                        <span>Copy Quote</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving || detail.status === 'SENT'}
                        onClick={() =>
                          handleUpdateStatus(detail.quoteId, 'SENT')
                        }
                        className="flex h-8.5 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E8EAED] bg-white text-xs font-semibold text-[#4E5661] hover:bg-[#FAFBFD] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Send className="size-3.5" />
                        <span>Mark as Sent</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDeleteQuote(detail.quoteId)}
                        className="flex h-8.5 w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Delete Quote</span>
                      </button>
                    </div>

                    {/* Quote Health Card */}
                    <QuoteHealthCard health={detail.currentVersion?.health} />

                    {/* Job Details Card */}
                    <div className="rounded-xl border border-[#E8EAED] bg-white p-3.5 space-y-2 text-[0.6875rem]">
                      <h3 className="text-xs font-bold text-[#1E2024]">
                        Job Details
                      </h3>
                      <div>
                        <p className="text-[#818995]">Job ID</p>
                        <p className="font-semibold text-[#1E2024]">
                          J-{detail.jobId.slice(-6).toUpperCase()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#818995]">Active Version</p>
                        <p className="font-semibold text-[#1E2024]">
                          {detail.currentVersion?.version ?? 'v1'} (
                          {detail.versions.length} total)
                        </p>
                      </div>
                      <div>
                        <p className="text-[#818995]">Last Updated</p>
                        <p className="font-semibold text-[#1E2024]">
                          {formatDateTime(detail.updatedAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {detailTab === 'versions' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="size-4 text-[#FF4F12]" />
                    <h3 className="text-xs font-bold text-[#1E2024]">
                      Version History ({detail.versions.length})
                    </h3>
                  </div>
                  {detail.versions.map((ver) => {
                    const isCurrent = ver.versionId === detail.currentVersionId;
                    return (
                      <div
                        key={ver.versionId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EAED] bg-[#FAFBFD] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#1E2024]">
                              {ver.version}
                            </span>
                            <span className="truncate text-[#4E5661]">
                              {ver.title}
                            </span>
                            {isCurrent && (
                              <span className="rounded-full bg-[#E7F8EB] px-2 py-0.5 text-[0.625rem] font-semibold text-[#27A34D]">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[0.6875rem] text-[#818995]">
                            {formatDateTime(ver.createdAt)}
                          </p>
                        </div>
                        {!isCurrent && (
                          <button
                            type="button"
                            disabled={restoringId === ver.versionId}
                            onClick={() => handleRestoreVersion(ver.versionId)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DFE3E8] bg-white px-2.5 py-1.5 text-[0.6875rem] font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="size-3" />
                            <span>Restore</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {detailTab === 'activity' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="size-4 text-[#3B82F6]" />
                    <h3 className="text-xs font-bold text-[#1E2024]">
                      Activity History ({detail.activities.length})
                    </h3>
                  </div>
                  {detail.activities.map((act) => (
                    <div
                      key={act.activityId}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#F0F2F5] bg-[#FAFBFD] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#1E2024]">
                            {act.title}
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[0.5625rem] font-bold',
                              act.initiator === 'AI'
                                ? 'bg-[#F3EEFE] text-[#7C3AED]'
                                : 'bg-[#EEF4FF] text-[#3B82F6]',
                            )}
                          >
                            {act.initiator}
                          </span>
                        </div>
                        {act.description && (
                          <p className="mt-0.5 text-[0.6875rem] text-[#68717D]">
                            {act.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-[0.6875rem] text-[#9AA1A9]">
                        {formatDateTime(act.occurredAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === 'details' && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-[#1E2024]">
                    Full Quote Markdown (
                    {detail.currentVersion?.version ?? 'v1'})
                  </h3>
                  <pre className="whitespace-pre-wrap rounded-xl border border-[#E8EAED] bg-[#FAFBFD] p-4 font-sans text-xs leading-relaxed text-[#3E454F]">
                    {detail.currentVersion?.details}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
