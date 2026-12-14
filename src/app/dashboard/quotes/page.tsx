'use client';

import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  History,
  Loader2,
  Pencil,
  Plus,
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

type FilterTab = 'ALL' | 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED';

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'All Quotes' },
  { key: 'DRAFT', label: 'Draft' },
  { key: 'SENT', label: 'Sent' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

const STATUS_BADGE_MAP: Record<
  ApiQuoteStatus,
  { label: string; className: string }
> = {
  DRAFT: { label: 'Draft', className: 'bg-[#FFF4E5] text-[#D97706]' },
  READY: { label: 'Ready', className: 'bg-[#E7F8EB] text-[#27A34D]' },
  SENT: { label: 'Sent', className: 'bg-[#EAF1FF] text-[#3978DC]' },
  VIEWED: { label: 'Viewed', className: 'bg-[#F3EEFE] text-[#7C3AED]' },
  APPROVED: { label: 'Approved', className: 'bg-[#E4F7E8] text-[#15803D]' },
  REJECTED: { label: 'Rejected', className: 'bg-[#FEECEC] text-[#DC2626]' },
  EXPIRED: { label: 'Expired', className: 'bg-[#F0F2F5] text-[#68717D]' },
};

const FIELD_CLASS =
  'w-full rounded-lg border border-[#DFE3E8] bg-white px-3 py-2 text-xs text-[#20242A] outline-none focus:border-[#FF5A1F]';

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function StatusBadge({ status }: { status: ApiQuoteStatus }) {
  const meta = STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.DRAFT;
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-lg px-2.5 py-0.5 text-[0.6875rem] font-semibold',
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function HealthChecklist({ health }: { health?: ApiQuoteHealth | null }) {
  if (!health) return null;
  const items = [
    { label: 'Scope defined', ok: health.scopeDefined },
    { label: 'Labour estimated', ok: health.labourEstimated },
    { label: 'Materials listed', ok: health.materialsAdded },
    { label: 'Pricing set', ok: health.pricingSet },
    { label: 'Customer message', ok: health.customerMessage },
  ];
  const passed = items.filter((item) => item.ok === true).length;

  return (
    <div className="rounded-2xl border border-[#E8EAED] bg-white p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold text-[#1E2024]">Quote Health</h3>
        <span className="rounded-full bg-[#E7F8EB] px-2 py-0.5 text-[0.6875rem] font-bold text-[#27A34D]">
          {passed}/{items.length} checks
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-2 text-xs text-[#4E5661]"
          >
            <CheckCircle2
              className={cn(
                'size-3.5 shrink-0',
                item.ok ? 'text-[#27A34D]' : 'text-[#CBD2D9]',
              )}
            />
            <span>{item.label}</span>
          </div>
        ))}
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
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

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
    return quotes.filter((q) => {
      if (activeTab !== 'ALL' && q.status !== activeTab) return false;
      if (!query) return true;
      const title = q.currentVersion?.title ?? q.job?.title ?? '';
      return (
        title.toLowerCase().includes(query) ||
        q.jobId.toLowerCase().includes(query) ||
        q.quoteId.toLowerCase().includes(query)
      );
    });
  }, [quotes, activeTab, searchQuery]);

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

  const handleMarkSent = async () => {
    if (!detail?.currentVersion) return;
    setSaving(true);
    try {
      await Api(`/api/quotes/${detail.quoteId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: detail.currentVersion.title,
          details: detail.currentVersion.details,
          changeNote: 'Marked quote as Sent.',
          status: 'SENT',
        }),
      });
      toast.success('Quote marked as Sent.');
      await Promise.all([
        reloadQuotes(true),
        reloadQuoteDetail(detail.quoteId),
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

  const handleDeleteQuote = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      await Api(`/api/quotes/${detail.quoteId}`, { method: 'DELETE' });
      toast.success('Quote deleted.');
      setMobileShowDetail(false);
      setDetail(null);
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

  const handleSelectQuote = (quoteId: string) => {
    if (quoteId !== selectedQuoteId) {
      setLoadingDetail(true);
      setSelectedQuoteId(quoteId);
    }
    setMobileShowDetail(true);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#FAFBFD] overflow-hidden">
      {/* TOP FILTER & SEARCH BAR */}
      <div className="shrink-0 border-b border-[#E8EAED] bg-white px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {FILTER_TABS.map((tab) => {
              const count =
                tab.key === 'ALL'
                  ? quotes.length
                  : quotes.filter((q) => q.status === tab.key).length;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    active
                      ? 'bg-[#FFF1EA] text-[#FF5A1F]'
                      : 'text-[#68717D] hover:bg-[#F4F5F7] hover:text-[#1E2024]',
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[0.625rem]',
                      active
                        ? 'bg-white text-[#FF5A1F]'
                        : 'bg-[#F0F2F5] text-[#68717D]',
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#818995]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quotes..."
                className="h-9 w-full rounded-lg border border-[#E8EAED] bg-[#FAFBFD] pl-8 pr-3 text-xs text-[#1E2024] outline-none focus:border-[#FF5A1F] focus:bg-white"
              />
            </div>
            <Link
              href="/dashboard/chat"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3 text-xs font-semibold text-white hover:bg-[#E54E17] transition-colors"
            >
              <Plus className="size-3.5" />
              <span className="hidden sm:inline">New Quote</span>
            </Link>
          </div>
        </div>
      </div>

      {/* MAIN TWO-PANE BODY */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT LIST PANE */}
        <aside
          className={cn(
            'w-full lg:w-[360px] xl:w-[390px] shrink-0 border-r border-[#E8EAED] bg-white overflow-y-auto',
            mobileShowDetail ? 'hidden lg:block' : 'block',
          )}
        >
          {loadingList ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-[#68717D]">
              <Loader2 className="size-4 animate-spin text-[#FF5A1F]" />
              <span>Loading quotes...</span>
            </div>
          ) : filteredQuotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#FFF1EA] text-[#FF5A1F]">
                <FileText className="size-5" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-[#1E2024]">
                No quotes yet
              </h3>
              <p className="mt-1 text-xs text-[#68717D]">
                Generate a quote in Chat and it will appear here automatically.
              </p>
              <Link
                href="/dashboard/chat"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E54E17]"
              >
                <Sparkles className="size-3.5" />
                <span>Create Quote in Chat</span>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#F0F2F5]">
              {filteredQuotes.map((q) => {
                const title =
                  q.currentVersion?.title ?? q.job?.title ?? 'Untitled Quote';
                const parsed = q.currentVersion?.details
                  ? parseQuoteSections(q.currentVersion.details)
                  : null;
                const isSelected = q.quoteId === selectedQuoteId;

                return (
                  <button
                    key={q.quoteId}
                    type="button"
                    onClick={() => handleSelectQuote(q.quoteId)}
                    className={cn(
                      'w-full px-4 py-3.5 text-left transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-[#FFF7F3] border-l-3 border-l-[#FF5A1F]'
                        : 'hover:bg-[#FAFBFD]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-bold text-[#1E2024]">
                        {title}
                      </p>
                      <StatusBadge status={q.status} />
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#FF5A1F]">
                        {parsed?.priceRange ?? 'TBD'}
                      </span>
                      <span className="text-[0.6875rem] text-[#818995]">
                        {q.currentVersion?.version ?? 'v1'} ·{' '}
                        {formatShortDate(q.updatedAt)}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-[0.6875rem] text-[#68717D]">
                      Job #{q.jobId.slice(-6).toUpperCase()}
                      {q._count?.versions
                        ? ` · ${q._count.versions} revision${q._count.versions > 1 ? 's' : ''}`
                        : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* RIGHT DETAIL PANE */}
        <section
          className={cn(
            'min-w-0 flex-1 overflow-y-auto p-4 sm:p-6',
            mobileShowDetail ? 'block' : 'hidden lg:block',
          )}
        >
          {loadingDetail ? (
            <div className="flex items-center justify-center gap-2 py-20 text-xs text-[#68717D]">
              <Loader2 className="size-4 animate-spin text-[#FF5A1F]" />
              <span>Loading quote details...</span>
            </div>
          ) : !detail || !parsedCurrent ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[#68717D]">
              <FileText className="size-8 text-[#CBD2D9] mb-2" />
              <p>Select a quote from the list to view details and versions.</p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4 pb-8">
              {/* Mobile Back Button */}
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="inline-flex lg:hidden items-center gap-1.5 text-xs font-semibold text-[#4E5661] hover:text-[#1E2024]"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back to Quotes</span>
              </button>

              {/* QUOTE HEADER CARD */}
              <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={detail.status} />
                      <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[0.6875rem] font-semibold text-[#4E5661]">
                        {detail.currentVersion?.version ?? 'v1'}
                      </span>
                      <span className="text-[0.6875rem] text-[#818995]">
                        Job #{detail.jobId.slice(-6).toUpperCase()}
                      </span>
                    </div>
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className={cn(FIELD_CLASS, 'mt-2 text-sm font-bold')}
                      />
                    ) : (
                      <h2 className="mt-2 text-lg font-extrabold text-[#1E2024]">
                        {detail.currentVersion?.title ?? detail.job?.title}
                      </h2>
                    )}
                    <p className="mt-0.5 text-xs text-[#68717D]">
                      Last updated {formatDateTime(detail.updatedAt)}
                    </p>
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleSaveEdit}
                          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3 text-xs font-semibold text-white hover:bg-[#E54E17] disabled:opacity-50 cursor-pointer"
                        >
                          <Save className="size-3.5" />
                          <span>Save Version</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditing(false)}
                          className="inline-flex h-8.5 items-center gap-1 rounded-lg border border-[#DFE3E8] bg-white px-3 text-xs font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer"
                        >
                          <X className="size-3.5" />
                          <span>Cancel</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleCopyQuote}
                          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[#DFE3E8] bg-white px-3 text-xs font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer"
                        >
                          <Copy className="size-3.5" />
                          <span>Copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleStartEdit}
                          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[#DFE3E8] bg-white px-3 text-xs font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer"
                        >
                          <Pencil className="size-3.5" />
                          <span>Edit</span>
                        </button>
                        {detail.status !== 'SENT' && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={handleMarkSent}
                            className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3 text-xs font-semibold text-white hover:bg-[#E54E17] disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="size-3.5" />
                            <span>Mark Sent</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleDeleteQuote}
                          aria-label="Delete quote"
                          className="inline-flex h-8.5 items-center justify-center rounded-lg border border-red-200 bg-white px-2.5 text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3">
                    <input
                      type="text"
                      value={changeNote}
                      onChange={(e) => setChangeNote(e.target.value)}
                      placeholder="Optional change note (e.g. Adjusted labour hours)..."
                      className={FIELD_CLASS}
                    />
                  </div>
                )}
              </div>

              {/* ESTIMATED PRICE + LABOUR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#E8EAED] bg-white p-4">
                  <span className="text-[0.6875rem] font-semibold text-[#68717D]">
                    Estimated Quote Range (AUD)
                  </span>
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
                      className={cn(FIELD_CLASS, 'mt-1.5 font-bold')}
                    />
                  ) : (
                    <p className="mt-1 text-xl font-extrabold text-[#FF5A1F]">
                      {parsedCurrent.priceRange}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E8EAED] bg-white p-4">
                  <span className="text-[0.6875rem] font-semibold text-[#68717D]">
                    Labour Estimate
                  </span>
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
                      className={cn(FIELD_CLASS, 'mt-1.5')}
                    />
                  ) : (
                    <p className="mt-1 text-sm font-bold text-[#1E2024] whitespace-pre-wrap">
                      {parsedCurrent.labourEstimate}
                    </p>
                  )}
                </div>
              </div>

              {/* SCOPE OF WORK */}
              <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 sm:p-5">
                <h3 className="text-xs font-bold text-[#1E2024] mb-2">
                  Scope of Work
                </h3>
                {isEditing && editSections ? (
                  <textarea
                    rows={5}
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
                  <p className="text-xs leading-relaxed text-[#3E454F] whitespace-pre-wrap">
                    {parsedCurrent.jobScope}
                  </p>
                )}
              </div>

              {/* SUGGESTED MATERIALS */}
              <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 sm:p-5">
                <h3 className="text-xs font-bold text-[#1E2024] mb-2">
                  Suggested Materials
                </h3>
                {isEditing && editSections ? (
                  <textarea
                    rows={4}
                    value={editSections.materials.join('\n')}
                    onChange={(e) =>
                      setEditSections({
                        ...editSections,
                        materials: e.target.value
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="One material per line"
                    className={FIELD_CLASS}
                  />
                ) : parsedCurrent.materials.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-[#3E454F] list-disc pl-4">
                    {parsedCurrent.materials.map((mat, idx) => (
                      <li key={idx}>{mat}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#818995]">
                    No materials listed in this version.
                  </p>
                )}
              </div>

              {/* CUSTOMER MESSAGE */}
              <div className="rounded-2xl border border-[#E8EAED] bg-white p-4 sm:p-5">
                <h3 className="text-xs font-bold text-[#1E2024] mb-2">
                  Customer Message
                </h3>
                {isEditing && editSections ? (
                  <textarea
                    rows={5}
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
                  <p className="text-xs leading-relaxed text-[#3E454F] whitespace-pre-wrap">
                    {parsedCurrent.customerMessage || 'No customer message.'}
                  </p>
                )}
              </div>

              {/* QUOTE HEALTH */}
              <HealthChecklist health={detail.currentVersion?.health} />

              {/* VERSION HISTORY & ACTIVITY TRACE */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Versions */}
                <div className="rounded-2xl border border-[#E8EAED] bg-white p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <History className="size-3.5 text-[#FF5A1F]" />
                    <h3 className="text-xs font-bold text-[#1E2024]">
                      Version History ({detail.versions.length})
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {detail.versions.map((ver) => {
                      const isCurrent =
                        ver.versionId === detail.currentVersionId;
                      return (
                        <div
                          key={ver.versionId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#F0F2F5] bg-[#FAFBFD] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#1E2024]">
                                {ver.version}
                              </span>
                              {isCurrent && (
                                <span className="rounded-full bg-[#E7F8EB] px-1.5 py-0.5 text-[0.625rem] font-semibold text-[#27A34D]">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-[0.625rem] text-[#818995]">
                              {formatDateTime(ver.createdAt)}
                            </p>
                          </div>
                          {!isCurrent && (
                            <button
                              type="button"
                              disabled={restoringId === ver.versionId}
                              onClick={() =>
                                handleRestoreVersion(ver.versionId)
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#DFE3E8] bg-white px-2.5 py-1 text-[0.6875rem] font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="size-3" />
                              <span>Restore</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Activity Trace */}
                <div className="rounded-2xl border border-[#E8EAED] bg-white p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="size-3.5 text-[#3B82F6]" />
                    <h3 className="text-xs font-bold text-[#1E2024]">
                      Activity History ({detail.activities.length})
                    </h3>
                  </div>
                  <div className="space-y-2.5">
                    {detail.activities.map((act) => (
                      <div
                        key={act.activityId}
                        className="flex items-start justify-between gap-2 text-xs border-b border-[#F4F5F7] pb-2 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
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
                        <span className="shrink-0 text-[0.625rem] text-[#9AA1A9]">
                          {formatDateTime(act.occurredAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
