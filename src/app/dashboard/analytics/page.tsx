'use client';

import { startOfDay, startOfMonth, startOfYear, subDays } from 'date-fns';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Crown,
  DollarSign,
  Eye,
  FileCheck2,
  FileText,
  MousePointerClick,
  Sparkles,
  Upload,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { type DateRange } from 'react-day-picker';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { usePage } from '@/context/PageContext';
import { cn } from '@/lib/utils';

import {
  CONVERSION_FUNNEL_BY_PERIOD,
  DonutSegment,
  formatDateRangeLabel,
  FunnelStep,
  getComparisonPeriod,
  getKpiMetricsForRange,
  getQuotesTrendForRange,
  getRevenueTrendForRange,
  Granularity,
  KpiMetric,
  LIVE_OVERVIEW_ITEMS,
  LiveMetricItem,
  PeriodFilter,
  RECENT_ACTIVITIES,
  RecentActivityItem,
  REVENUE_BREAKDOWN_SEGMENTS,
  TOP_TRADES_BY_PERIOD,
  USER_ACTIVITY_SEGMENTS,
} from './data';

const GRANULARITY_OPTIONS: Granularity[] = ['Daily', 'Weekly', 'Monthly'];
const THIS_PERIOD: PeriodFilter = 'This Period';
const PERIOD_OPTIONS: PeriodFilter[] = [THIS_PERIOD, 'Last Period'];
const CARD_BASE_CLASS =
  'rounded-2xl border border-[#E8EAED] bg-white shadow-2xs';
const CARD_PADDED_CLASS = `${CARD_BASE_CLASS} p-4 sm:p-5`;
const SELECT_WRAPPER_CLASS =
  'relative inline-flex items-center rounded-lg border border-[#E8EAED] bg-[#FAFBFD] text-[0.6875rem] font-medium text-[#4E5661] hover:bg-[#F3F5F8] transition-colors';

function KpiIcon({
  id,
  className,
}: {
  id: KpiMetric['id'];
  className: string;
}) {
  switch (id) {
    case 'total-users':
      return <Users className={className} />;
    case 'quotes-generated':
      return <FileText className={className} />;
    case 'quotes-exported':
      return <CheckCircle2 className={className} />;
    case 'mrr':
      return <DollarSign className={className} />;
    case 'active-subscribers':
      return <Crown className={className} />;
    case 'cancel-rate':
      return <UserMinus className={className} />;
  }
}

function LiveIcon({
  id,
  className,
}: {
  id: LiveMetricItem['id'];
  className: string;
}) {
  switch (id) {
    case 'online':
      return <Users className={className} />;
    case 'generated':
      return <FileText className={className} />;
    case 'exported':
      return <FileCheck2 className={className} />;
    case 'upgrades':
      return <Sparkles className={className} />;
    case 'revenue':
      return <DollarSign className={className} />;
  }
}

function FunnelIcon({ id }: { id: FunnelStep['id'] }) {
  const cls = 'size-3.5 text-[#818995] shrink-0';
  switch (id) {
    case 'visitors':
      return <Eye className={cls} />;
    case 'signups':
      return <UserPlus className={cls} />;
    case 'first-quote':
      return <FileText className={cls} />;
    case 'exported':
      return <Upload className={cls} />;
    case 'upgrade-clicked':
      return <MousePointerClick className={cls} />;
    case 'payment-success':
      return <CreditCard className={cls} />;
  }
}

function ActivityIcon({ type }: { type: RecentActivityItem['type'] }) {
  switch (type) {
    case 'signup':
      return (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EAF9EE] text-[#22C55E]">
          <UserPlus className="size-4" />
        </span>
      );
    case 'generated':
      return (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] text-[#3B82F6]">
          <FileText className="size-4" />
        </span>
      );
    case 'exported':
      return (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FFF1EA] text-[#FF5A1F]">
          <Upload className="size-4" />
        </span>
      );
    case 'upgrade':
      return (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F3EEFE] text-[#8B5CF6]">
          <ArrowUpCircle className="size-4" />
        </span>
      );
    case 'payment':
      return (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#EAF9EE] text-[#22C55E]">
          <DollarSign className="size-4" />
        </span>
      );
  }
}

interface TooltipPayloadEntry {
  dataKey?: string;
  value?: number;
  payload?: { fullDate?: string };
}

function QuotesTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;

  const fullDate = payload[0]?.payload?.fullDate ?? '';
  const thisPeriodVal =
    payload.find((p) => p.dataKey === 'thisPeriod')?.value ?? 0;
  const prevPeriodVal =
    payload.find((p) => p.dataKey === 'previousPeriod')?.value ?? 0;

  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-semibold text-[#1E2024] mb-1.5">{fullDate}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[#FF5A1F] font-medium">
            <span className="size-2 rounded-full bg-[#FF5A1F]" />
            This Period
          </span>
          <span className="font-bold text-[#1E2024]">
            {thisPeriodVal.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[#68717D]">
            <span className="size-2 rounded-full bg-[#9CA3AF]" />
            Previous Period
          </span>
          <span className="font-bold text-[#1E2024]">
            {prevPeriodVal.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}

function RevenueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;

  const fullDate = payload[0]?.payload?.fullDate ?? '';
  const arrVal = payload.find((p) => p.dataKey === 'arr')?.value ?? 0;
  const mrrVal = payload.find((p) => p.dataKey === 'mrr')?.value ?? 0;

  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-semibold text-[#1E2024] mb-1.5">{fullDate}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[#3B82F6] font-medium">
            <span className="size-2 rounded-full bg-[#3B82F6]" />
            ARR
          </span>
          <span className="font-bold text-[#1E2024]">
            ${arrVal.toLocaleString()}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[#FF5A1F] font-medium">
            <span className="size-2 rounded-full bg-[#FF5A1F]" />
            MRR
          </span>
          <span className="font-bold text-[#1E2024]">
            ${mrrVal.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}

interface ActiveSectorProps {
  cx?: number;
  cy?: number;
  innerRadius?: number;
  outerRadius?: number;
  startAngle?: number;
  endAngle?: number;
  fill?: string;
}

function renderActiveDonutShape(props: unknown) {
  const {
    cx = 0,
    cy = 0,
    innerRadius = 0,
    outerRadius = 0,
    startAngle = 0,
    endAngle = 0,
    fill = '#FF5A1F',
  } = props as ActiveSectorProps;

  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 1}
        outerRadius={outerRadius + 5}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={3}
      />
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={outerRadius + 7}
        outerRadius={outerRadius + 9.5}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        fillOpacity={0.28}
        cornerRadius={2}
      />
    </g>
  );
}

function DonutCard({
  title,
  centerValue,
  centerLabel,
  segments,
}: {
  title: string;
  centerValue: string;
  centerLabel: string;
  segments: DonutSegment[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeSegment = activeIndex !== null ? segments[activeIndex] : null;

  return (
    <div className={cn(CARD_BASE_CLASS, 'p-4 sm:p-5 flex flex-col')}>
      <h2 className="text-sm font-bold text-[#1E2024]">{title}</h2>

      <div className="mt-4 flex-1 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
        <div className="relative size-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={segments}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={72}
                paddingAngle={2}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                activeIndex={activeIndex ?? undefined}
                activeShape={renderActiveDonutShape}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                isAnimationActive
                animationDuration={450}
              >
                {segments.map((segment, index) => (
                  <Cell
                    key={segment.name}
                    fill={segment.color}
                    fillOpacity={
                      activeIndex === null || activeIndex === index ? 1 : 0.32
                    }
                    className="cursor-pointer outline-none transition-opacity duration-200"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5 transition-all duration-200">
            {activeSegment ? (
              <>
                <span
                  className="text-lg font-extrabold leading-tight tabular-nums"
                  style={{ color: activeSegment.color }}
                >
                  {activeSegment.displayValue}
                </span>
                <span className="mt-0.5 max-w-[92px] truncate text-[0.625rem] font-semibold text-[#1E2024]">
                  {activeSegment.name}
                </span>
                <span className="mt-0.5 text-[0.625rem] font-medium text-[#68717D] tabular-nums">
                  {activeSegment.percentage}
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-extrabold text-[#1E2024] leading-tight tabular-nums">
                  {centerValue}
                </span>
                <span className="text-[0.6875rem] text-[#68717D] mt-0.5">
                  {centerLabel}
                </span>
              </>
            )}
          </div>
        </div>

        <ul className="w-full flex-1 space-y-1 text-xs">
          {segments.map((segment, index) => {
            const isActive = activeIndex === index;
            const isDimmed = activeIndex !== null && !isActive;
            return (
              <li
                key={segment.name}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 cursor-pointer transition-all duration-150',
                  isActive && 'bg-[#F4F6F9]',
                  isDimmed && 'opacity-50',
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'size-2.5 shrink-0 rounded-xs transition-transform duration-150',
                      isActive && 'scale-125',
                    )}
                    style={{ backgroundColor: segment.color }}
                  />
                  <span
                    className={cn(
                      'truncate font-medium transition-colors',
                      isActive
                        ? 'text-[#1E2024] font-semibold'
                        : 'text-[#4E5661]',
                    )}
                  >
                    {segment.name}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-bold text-[#1E2024]">
                    {segment.displayValue}
                  </span>{' '}
                  <span className="text-[#818995] text-[0.6875rem]">
                    ({segment.percentage})
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function SmallSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: T[];
  onChange: (val: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className={SELECT_WRAPPER_CLASS}>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="appearance-none bg-transparent py-1.5 sm:py-1 pl-2.5 pr-6 text-[0.6875rem] font-medium text-[#4E5661] focus:outline-none cursor-pointer"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-3 text-[#68717D]" />
    </div>
  );
}

interface DatePreset {
  id: string;
  label: string;
  getRange: (today: Date) => { from: Date; to: Date };
}

const DATE_PRESETS: DatePreset[] = [
  {
    id: 'today',
    label: 'Today',
    getRange: (today) => ({ from: today, to: today }),
  },
  {
    id: '7d',
    label: 'Last 7 days',
    getRange: (today) => ({ from: subDays(today, 6), to: today }),
  },
  {
    id: '30d',
    label: 'Last 30 days',
    getRange: (today) => ({ from: subDays(today, 29), to: today }),
  },
  {
    id: '90d',
    label: 'Last 90 days',
    getRange: (today) => ({ from: subDays(today, 89), to: today }),
  },
  {
    id: 'month',
    label: 'This month',
    getRange: (today) => ({ from: startOfMonth(today), to: today }),
  },
  {
    id: 'ytd',
    label: 'Year to date',
    getRange: (today) => ({ from: startOfYear(today), to: today }),
  },
];

function DynamicDateRangePicker({
  today,
  from,
  to,
  onApply,
}: {
  today: Date;
  from: Date;
  to: Date;
  onApply: (range: { from: Date; to: Date }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>({ from, to });

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDraft({ from, to });
    }
    setOpen(nextOpen);
  };

  const handlePresetClick = (preset: DatePreset) => {
    const nextRange = preset.getRange(today);
    setDraft(nextRange);
    onApply(nextRange);
    setOpen(false);
  };

  const handleApplyDraft = () => {
    if (!draft?.from) return;
    const nextFrom = draft.from;
    const nextTo = draft.to ?? draft.from;
    onApply({ from: nextFrom, to: nextTo });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Select date range"
          className="inline-flex items-center justify-between sm:justify-start gap-2.5 rounded-xl border border-[#E8EAED] bg-white px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-[#1E2024] shadow-2xs hover:bg-[#FAFBFD] transition-colors cursor-pointer w-full sm:w-auto"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <CalendarIcon className="size-3.5 shrink-0 text-[#68717D]" />
            <span className="truncate">{formatDateRangeLabel(from, to)}</span>
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-[#68717D]" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-auto max-w-[calc(100vw-1.75rem)] p-0 rounded-2xl border border-[#E8EAED] bg-white shadow-xl overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row">
          {/* Quick Presets */}
          <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible border-b sm:border-b-0 sm:border-r border-[#F0F2F5] bg-[#FAFBFD] p-2.5 sm:w-36 shrink-0">
            {DATE_PRESETS.map((preset) => {
              const presetRange = preset.getRange(today);
              const isSelected =
                presetRange.from.getTime() === from.getTime() &&
                presetRange.to.getTime() === to.getTime();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={cn(
                    'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-[#FFF1EA] text-[#FF5A1F] font-semibold'
                      : 'text-[#4E5661] hover:bg-white hover:text-[#1E2024]',
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Calendar Range Selector */}
          <div className="flex flex-col">
            <Calendar
              mode="range"
              selected={draft}
              onSelect={setDraft}
              defaultMonth={draft?.to ?? today}
              captionLayout="dropdown"
              startMonth={new Date(2020, 0)}
              endMonth={today}
              disabled={{ after: today }}
              numberOfMonths={1}
              className="p-3"
            />
            <div className="flex items-center justify-between gap-2 border-t border-[#F0F2F5] px-3 py-2.5 bg-[#FAFBFD]">
              <span className="text-[0.6875rem] text-[#68717D] truncate">
                {draft?.from
                  ? formatDateRangeLabel(draft.from, draft.to ?? draft.from)
                  : 'Pick start & end dates'}
              </span>
              <button
                type="button"
                disabled={!draft?.from}
                onClick={handleApplyDraft}
                className="shrink-0 rounded-lg bg-[#FF5A1F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E54E17] disabled:opacity-40 transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function AnalyticsPage() {
  const { setPageInfo } = usePage();

  useEffect(() => {
    setPageInfo({
      content: {
        active: true,
        title: { active: true, content: 'Analytics Overview' },
        description: { active: true, content: '' },
      },
    });
  }, [setPageInfo]);
  const today = useMemo(() => startOfDay(new Date()), []);
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>(() => ({
    from: subDays(today, 29),
    to: today,
  }));
  const [quotesGranularity, setQuotesGranularity] =
    useState<Granularity>('Daily');
  const [revenueGranularity, setRevenueGranularity] =
    useState<Granularity>('Daily');
  const [funnelPeriod, setFunnelPeriod] = useState<PeriodFilter>(THIS_PERIOD);
  const [tradesPeriod, setTradesPeriod] = useState<PeriodFilter>(THIS_PERIOD);
  const [showAllActivityModal, setShowAllActivityModal] = useState(false);

  const comparison = useMemo(
    () => getComparisonPeriod(dateRange.from, dateRange.to),
    [dateRange.from, dateRange.to],
  );
  const kpiMetrics = useMemo(
    () => getKpiMetricsForRange(dateRange.from, dateRange.to),
    [dateRange.from, dateRange.to],
  );
  const quotesTrend = useMemo(
    () =>
      getQuotesTrendForRange(dateRange.from, dateRange.to, quotesGranularity),
    [dateRange.from, dateRange.to, quotesGranularity],
  );
  const revenueTrend = useMemo(
    () =>
      getRevenueTrendForRange(dateRange.from, dateRange.to, revenueGranularity),
    [dateRange.from, dateRange.to, revenueGranularity],
  );
  const funnelSteps = CONVERSION_FUNNEL_BY_PERIOD[funnelPeriod];
  const topTrades = TOP_TRADES_BY_PERIOD[tradesPeriod];
  const maxTradeCount = topTrades[0]?.count || 1;

  return (
    <div className="h-full w-full overflow-y-auto bg-[#FAFBFD]">
      <div className="mx-auto max-w-[1600px] px-3.5 py-4 pb-8 sm:px-6 sm:py-5 space-y-4">
        {/* TOP DATE RANGE CONTROLS */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-2.5">
          <DynamicDateRangePicker
            today={today}
            from={dateRange.from}
            to={dateRange.to}
            onApply={setDateRange}
          />

          <div className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl border border-[#E8EAED] bg-white px-3 py-2 text-xs text-[#68717D] shadow-2xs w-full sm:w-auto">
            <span className="font-semibold text-[#22C55E]">vs</span>
            <span className="font-medium text-[#4E5661]">
              {comparison.compareLabel}
            </span>
          </div>
        </div>

        {/* MOBILE & TABLET LIVE OVERVIEW QUICK BAR (< xl) */}
        <div className={cn(CARD_BASE_CLASS, 'p-3.5 sm:p-4 xl:hidden')}>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs sm:text-sm font-bold text-[#1E2024]">
              Live Overview
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold text-[#22C55E]">
              <span className="size-2 rounded-full bg-[#22C55E] animate-pulse" />
              Live
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {LIVE_OVERVIEW_ITEMS.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between sm:flex-col sm:items-start gap-1.5 rounded-xl bg-[#FAFBFD] border border-[#F0F2F5] px-2.5 py-2"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-md',
                      item.iconBg,
                      item.iconColor,
                    )}
                  >
                    <LiveIcon id={item.id} className="size-3" />
                  </span>
                  <span className="truncate text-[0.6875rem] text-[#4E5661] font-medium">
                    {item.label}
                  </span>
                </div>
                <span className="shrink-0 text-xs sm:text-sm font-extrabold text-[#1E2024] tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* MAIN TWO-COLUMN ASYMMETRIC GRID */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_296px] 2xl:grid-cols-[1fr_316px] gap-4 items-start">
          {/* LEFT MAIN AREA */}
          <div className="min-w-0 space-y-4">
            {/* ROW 1: 6 KPI CARDS — 2x3 on phone, 3x2 on tablet, 6x1 on desktop */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
              {kpiMetrics.map((metric) => (
                <div
                  key={metric.id}
                  className={cn(
                    CARD_BASE_CLASS,
                    'p-3 sm:p-3.5 flex flex-col items-center text-center transition-shadow hover:shadow-sm',
                  )}
                >
                  <div className="flex items-center justify-center gap-1.5 max-w-full">
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-full',
                        metric.iconBg,
                        metric.iconColor,
                      )}
                    >
                      <KpiIcon id={metric.id} className="size-3.5" />
                    </span>
                    <span className="text-[0.6875rem] font-semibold text-[#4E5661] truncate">
                      {metric.label}
                    </span>
                  </div>

                  <p className="mt-2 sm:mt-2.5 text-lg sm:text-[1.375rem] font-extrabold text-[#1E2024] tracking-tight tabular-nums">
                    {metric.value}
                  </p>

                  <div
                    className={cn(
                      'mt-1 sm:mt-1.5 inline-flex items-center gap-0.5 text-[0.6875rem] font-bold',
                      metric.isPositive ? 'text-[#22C55E]' : 'text-[#EF4444]',
                    )}
                  >
                    {metric.isPositive ? (
                      <ArrowUp className="size-3 stroke-[2.75]" />
                    ) : (
                      <ArrowDown className="size-3 stroke-[2.75]" />
                    )}
                    <span>{metric.change}</span>
                  </div>

                  <span className="mt-1 text-[0.625rem] text-[#818995] truncate max-w-full">
                    {metric.compareText}
                  </span>
                </div>
              ))}
            </div>

            {/* ROW 2: QUOTES GENERATED CHART + USER ACTIVITY DONUT */}
            <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_1fr] gap-4">
              {/* Quotes Generated Area Chart */}
              <div className={CARD_PADDED_CLASS}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#1E2024]">
                    Quotes Generated
                  </h2>
                  <SmallSelect
                    ariaLabel="Quotes granularity"
                    value={quotesGranularity}
                    options={GRANULARITY_OPTIONS}
                    onChange={setQuotesGranularity}
                  />
                </div>

                {/* Legend */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.6875rem] text-[#68717D]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#20242A]">
                    <span className="h-0.5 w-3.5 rounded-full bg-[#FF5A1F]" />
                    This Period
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 border-t-2 border-dashed border-[#9CA3AF]" />
                    Previous Period
                  </span>
                </div>

                <div className="mt-3 h-48 sm:h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={quotesTrend}
                      margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="quotesThisPeriodGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#FF5A1F"
                            stopOpacity={0.22}
                          />
                          <stop
                            offset="100%"
                            stopColor="#FF5A1F"
                            stopOpacity={0.01}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        stroke="#F0F2F5"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        interval="preserveStartEnd"
                        minTickGap={24}
                        tick={{ fill: '#818995', fontSize: 11 }}
                        dy={6}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#818995', fontSize: 11 }}
                      />
                      <Tooltip content={<QuotesTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="previousPeriod"
                        stroke="#9CA3AF"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                        fill="none"
                        dot={false}
                        activeDot={{ r: 4, fill: '#9CA3AF', stroke: '#fff' }}
                      />
                      <Area
                        type="monotone"
                        dataKey="thisPeriod"
                        stroke="#FF5A1F"
                        strokeWidth={2}
                        fill="url(#quotesThisPeriodGrad)"
                        dot={false}
                        activeDot={{
                          r: 5,
                          fill: '#FF5A1F',
                          stroke: '#fff',
                          strokeWidth: 2,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* User Activity Donut */}
              <DonutCard
                title="User Activity"
                centerValue="1,248"
                centerLabel="Total Users"
                segments={USER_ACTIVITY_SEGMENTS}
              />
            </div>

            {/* ROW 3: REVENUE OVERVIEW CHART + REVENUE BREAKDOWN DONUT */}
            <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_1fr] gap-4">
              {/* Revenue Overview Dual Area Chart */}
              <div className={CARD_PADDED_CLASS}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#1E2024]">
                    Revenue Overview
                  </h2>
                  <SmallSelect
                    ariaLabel="Revenue granularity"
                    value={revenueGranularity}
                    options={GRANULARITY_OPTIONS}
                    onChange={setRevenueGranularity}
                  />
                </div>

                {/* Legend */}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.6875rem] text-[#68717D]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#20242A]">
                    <span className="h-0.5 w-3.5 rounded-full bg-[#FF5A1F]" />
                    MRR
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#20242A]">
                    <span className="h-0.5 w-3.5 rounded-full bg-[#3B82F6]" />
                    ARR
                  </span>
                </div>

                <div className="mt-3 h-48 sm:h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={revenueTrend}
                      margin={{ top: 10, right: 8, left: -14, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="arrGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#3B82F6"
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="100%"
                            stopColor="#3B82F6"
                            stopOpacity={0.01}
                          />
                        </linearGradient>
                        <linearGradient
                          id="mrrGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#FF5A1F"
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="100%"
                            stopColor="#FF5A1F"
                            stopOpacity={0.01}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        stroke="#F0F2F5"
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        interval="preserveStartEnd"
                        minTickGap={24}
                        tick={{ fill: '#818995', fontSize: 11 }}
                        dy={6}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: '#818995', fontSize: 11 }}
                        tickFormatter={(v: number) =>
                          v === 0 ? '$0' : `$${Math.round(v / 1000)}K`
                        }
                      />
                      <Tooltip content={<RevenueTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="arr"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        fill="url(#arrGrad)"
                        dot={false}
                        activeDot={{
                          r: 4,
                          fill: '#3B82F6',
                          stroke: '#fff',
                          strokeWidth: 2,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="mrr"
                        stroke="#FF5A1F"
                        strokeWidth={2}
                        fill="url(#mrrGrad)"
                        dot={false}
                        activeDot={{
                          r: 4,
                          fill: '#FF5A1F',
                          stroke: '#fff',
                          strokeWidth: 2,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Revenue Breakdown Donut */}
              <DonutCard
                title="Revenue Breakdown"
                centerValue="$12,450"
                centerLabel="MRR"
                segments={REVENUE_BREAKDOWN_SEGMENTS}
              />
            </div>
          </div>

          {/* RIGHT SIDEBAR COLUMN — 2-col balanced grid on tablet (Funnel + Top Trades), 3-card vertical sidebar on desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4">
            {/* Live Overview Card (Desktop xl+ only; mobile/tablet shows quick bar at top) */}
            <div className={cn(CARD_BASE_CLASS, 'p-4 hidden xl:block')}>
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-sm font-bold text-[#1E2024]">
                  Live Overview
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold text-[#22C55E]">
                  <span className="size-2 rounded-full bg-[#22C55E] animate-pulse" />
                  Live
                </span>
              </div>

              <div className="space-y-2.5">
                {LIVE_OVERVIEW_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'flex size-6 shrink-0 items-center justify-center rounded-md',
                          item.iconBg,
                          item.iconColor,
                        )}
                      >
                        <LiveIcon id={item.id} className="size-3.5" />
                      </span>
                      <span className="truncate text-[#4E5661] font-medium">
                        {item.label}{' '}
                        {item.subLabel && (
                          <span className="text-[#818995] font-normal">
                            {item.subLabel}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 font-bold text-[#1E2024] tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Conversion Funnel Card */}
            <div className={cn(CARD_BASE_CLASS, 'p-4')}>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 className="text-sm font-bold text-[#1E2024]">
                  Conversion Funnel
                </h2>
                <SmallSelect
                  ariaLabel="Conversion funnel period"
                  value={funnelPeriod}
                  options={PERIOD_OPTIONS}
                  onChange={setFunnelPeriod}
                />
              </div>

              <div className="space-y-2.5">
                {funnelSteps.map((step) => (
                  <div
                    key={step.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FunnelIcon id={step.id} />
                      <span className="truncate text-[#4E5661] font-medium">
                        {step.label}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-bold text-[#1E2024]">
                        {step.count}
                      </span>
                      {step.rate ? (
                        <span className="w-11 text-center rounded-md bg-[#FFF1EA] px-1.5 py-0.5 text-[0.625rem] font-bold text-[#FF5A1F]">
                          {step.rate}
                        </span>
                      ) : (
                        <span className="w-11" />
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Trades (By Quotes) Card */}
            <div className={cn(CARD_BASE_CLASS, 'p-4')}>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 className="text-sm font-bold text-[#1E2024]">
                  Top Trades{' '}
                  <span className="text-[0.6875rem] font-normal text-[#818995]">
                    (By Quotes)
                  </span>
                </h2>
                <SmallSelect
                  ariaLabel="Top trades period"
                  value={tradesPeriod}
                  options={PERIOD_OPTIONS}
                  onChange={setTradesPeriod}
                />
              </div>

              <div className="space-y-3">
                {topTrades.map((trade) => {
                  const barWidth = Math.round(
                    (trade.count / maxTradeCount) * 100,
                  );
                  return (
                    <div
                      key={trade.rank}
                      className="flex items-center gap-2.5 text-xs"
                    >
                      <span
                        className={cn(
                          'flex size-5.5 shrink-0 items-center justify-center rounded-md text-[0.6875rem] font-bold',
                          trade.rank <= 2
                            ? 'bg-[#FFF1EA] text-[#FF5A1F]'
                            : 'bg-[#F3F5F8] text-[#68717D]',
                        )}
                      >
                        {trade.rank}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-[#20242A]">
                            {trade.name}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            <span className="font-bold text-[#1E2024]">
                              {trade.displayCount}
                            </span>{' '}
                            <span className="text-[0.6875rem] text-[#818995] ml-1">
                              {trade.displayPercentage}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#F0F2F5]">
                          <div
                            className="h-full rounded-full bg-[#FF6B35]"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM FULL-WIDTH ROW: RECENT ACTIVITY */}
        <div className={CARD_PADDED_CLASS}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#1E2024]">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => setShowAllActivityModal(true)}
              className="inline-flex sm:hidden items-center gap-1 text-xs font-semibold text-[#3B82F6] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-4">
            {RECENT_ACTIVITIES.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 min-w-0 rounded-xl bg-[#FAFBFD] p-2.5 sm:rounded-none sm:bg-transparent sm:p-0"
              >
                <ActivityIcon type={item.type} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#1E2024]">
                    {item.title}
                  </p>
                  <p className="truncate text-[0.6875rem] text-[#68717D] mt-0.5">
                    {item.subtitle}
                  </p>
                  <p className="text-[0.625rem] text-[#9AA1A9] mt-0.5">
                    {item.timeAgo}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 hidden sm:flex justify-end">
            <button
              type="button"
              onClick={() => setShowAllActivityModal(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B82F6] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              <span>View All Activity</span>
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* VIEW ALL ACTIVITY MODAL */}
      {showAllActivityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-[#DFE3E8] bg-white p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E8EAED] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#1E2024]">
                  All Recent Activity
                </h3>
                <p className="text-xs text-[#68717D]">
                  Real-time workspace and subscription events
                </p>
              </div>
              <button
                type="button"
                aria-label="Close activity modal"
                onClick={() => setShowAllActivityModal(false)}
                className="rounded-md p-1.5 text-[#818995] hover:bg-neutral-100 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto divide-y divide-[#F0F2F5]">
              {RECENT_ACTIVITIES.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ActivityIcon type={item.type} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#1E2024]">
                        {item.title}
                      </p>
                      <p className="truncate text-[0.6875rem] text-[#68717D]">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[0.6875rem] text-[#9AA1A9]">
                    {item.timeAgo}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-end border-t border-[#E8EAED] pt-3">
              <button
                type="button"
                onClick={() => setShowAllActivityModal(false)}
                className="h-9 rounded-lg border border-[#DFE3E8] px-4 text-xs font-semibold text-[#4E5661] hover:bg-neutral-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
