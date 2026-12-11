import {
  addDays,
  differenceInCalendarDays,
  format,
  isSameYear,
  subDays,
} from 'date-fns';

export type DateRangeKey = '30d' | '7d' | '90d';
export type Granularity = 'Daily' | 'Weekly' | 'Monthly';
export type PeriodFilter = 'This Period' | 'Last Period';

export interface DateRangeOption {
  key: DateRangeKey;
  label: string;
  compareLabel: string;
  shortCompare: string;
}

export interface KpiMetric {
  id:
    | 'total-users'
    | 'quotes-generated'
    | 'quotes-exported'
    | 'mrr'
    | 'active-subscribers'
    | 'cancel-rate';
  label: string;
  value: string;
  change: string;
  isPositive: boolean;
  compareText: string;
  iconBg: string;
  iconColor: string;
}

export interface QuotesTrendPoint {
  date: string;
  fullDate: string;
  thisPeriod: number;
  previousPeriod: number;
}

export interface RevenueTrendPoint {
  date: string;
  fullDate: string;
  mrr: number;
  arr: number;
}

export interface DonutSegment {
  name: string;
  value: number;
  displayValue: string;
  percentage: string;
  color: string;
}

export interface LiveMetricItem {
  id: 'online' | 'generated' | 'exported' | 'upgrades' | 'revenue';
  label: string;
  subLabel?: string;
  value: string;
  iconBg: string;
  iconColor: string;
}

export interface FunnelStep {
  id:
    | 'visitors'
    | 'signups'
    | 'first-quote'
    | 'exported'
    | 'upgrade-clicked'
    | 'payment-success';
  label: string;
  count: string;
  rate?: string;
}

export interface TradeRankItem {
  rank: number;
  name: string;
  count: number;
  displayCount: string;
  percentage: number;
  displayPercentage: string;
}

export interface RecentActivityItem {
  id: string;
  type: 'signup' | 'generated' | 'exported' | 'upgrade' | 'payment';
  title: string;
  subtitle: string;
  timeAgo: string;
}

const COMPARE_30D = 'vs Apr 12 – May 11';
const COMPARE_7D = 'vs May 27 – Jun 3';
const COMPARE_90D = 'vs Dec 12 – Mar 11';
const SUB_TODAY = '(Today)';
const LABEL_QUOTES_GENERATED = 'Quotes Generated';
const LABEL_QUOTES_EXPORTED = 'Quotes Exported';
const LABEL_TOTAL_USERS = 'Total Users';
const LABEL_ACTIVE_SUBSCRIBERS = 'Active Subscribers';
const LABEL_CANCEL_RATE = 'Cancel Rate';

const BG_ORANGE = 'bg-[#FFF1EA]';
const TEXT_ORANGE = 'text-[#FF5A1F]';
const BG_BLUE = 'bg-[#EEF4FF]';
const TEXT_BLUE = 'text-[#3B82F6]';
const BG_GREEN = 'bg-[#EAF9EE]';
const TEXT_GREEN = 'text-[#22C55E]';
const BG_PURPLE = 'bg-[#F3EEFE]';
const TEXT_PURPLE = 'text-[#8B5CF6]';
const BG_AMBER = 'bg-[#FFF4E5]';
const TEXT_AMBER = 'text-[#F59E0B]';
const BG_RED = 'bg-[#FEECEC]';
const TEXT_RED = 'text-[#EF4444]';

interface KpiBase {
  id: KpiMetric['id'];
  label: string;
  isPositive: boolean;
  iconBg: string;
  iconColor: string;
}

const KPI_BASES: KpiBase[] = [
  {
    id: 'total-users',
    label: LABEL_TOTAL_USERS,
    isPositive: true,
    iconBg: BG_ORANGE,
    iconColor: TEXT_ORANGE,
  },
  {
    id: 'quotes-generated',
    label: LABEL_QUOTES_GENERATED,
    isPositive: true,
    iconBg: BG_BLUE,
    iconColor: TEXT_BLUE,
  },
  {
    id: 'quotes-exported',
    label: LABEL_QUOTES_EXPORTED,
    isPositive: true,
    iconBg: BG_GREEN,
    iconColor: TEXT_GREEN,
  },
  {
    id: 'mrr',
    label: 'MRR',
    isPositive: true,
    iconBg: BG_PURPLE,
    iconColor: TEXT_PURPLE,
  },
  {
    id: 'active-subscribers',
    label: LABEL_ACTIVE_SUBSCRIBERS,
    isPositive: true,
    iconBg: BG_AMBER,
    iconColor: TEXT_AMBER,
  },
  {
    id: 'cancel-rate',
    label: LABEL_CANCEL_RATE,
    isPositive: false,
    iconBg: BG_RED,
    iconColor: TEXT_RED,
  },
];

function buildKpiMetrics(
  compareText: string,
  values: [string, string][],
): KpiMetric[] {
  return KPI_BASES.map((base, idx) => ({
    ...base,
    value: values[idx][0],
    change: values[idx][1],
    compareText,
  }));
}

export const DATE_RANGE_OPTIONS: DateRangeOption[] = [
  {
    key: '30d',
    label: 'May 12 – Jun 10, 2024',
    compareLabel: 'Apr 12 – May 11, 2024',
    shortCompare: COMPARE_30D,
  },
  {
    key: '7d',
    label: 'Jun 4 – Jun 10, 2024',
    compareLabel: 'May 27 – Jun 3, 2024',
    shortCompare: COMPARE_7D,
  },
  {
    key: '90d',
    label: 'Mar 12 – Jun 10, 2024',
    compareLabel: 'Dec 12 – Mar 11, 2024',
    shortCompare: COMPARE_90D,
  },
];

export const KPI_METRICS_BY_RANGE: Record<DateRangeKey, KpiMetric[]> = {
  '30d': buildKpiMetrics(COMPARE_30D, [
    ['1,248', '18.6%'],
    ['3,672', '24.8%'],
    ['1,890', '22.1%'],
    ['$12,450', '31.4%'],
    ['342', '16.3%'],
    ['4.2%', '1.1pp'],
  ]),
  '7d': buildKpiMetrics(COMPARE_7D, [
    ['312', '11.4%'],
    ['948', '19.2%'],
    ['496', '15.8%'],
    ['$12,450', '8.2%'],
    ['342', '4.6%'],
    ['3.9%', '0.4pp'],
  ]),
  '90d': buildKpiMetrics(COMPARE_90D, [
    ['3,410', '42.1%'],
    ['10,284', '38.5%'],
    ['5,312', '35.0%'],
    ['$12,450', '54.2%'],
    ['342', '29.8%'],
    ['4.5%', '0.8pp'],
  ]),
};

export const QUOTES_TREND_DATA: Record<Granularity, QuotesTrendPoint[]> = {
  Daily: [
    {
      date: 'May 12',
      fullDate: 'May 12, 2024',
      thisPeriod: 250,
      previousPeriod: 110,
    },
    {
      date: 'May 15',
      fullDate: 'May 15, 2024',
      thisPeriod: 465,
      previousPeriod: 270,
    },
    {
      date: 'May 17',
      fullDate: 'May 17, 2024',
      thisPeriod: 430,
      previousPeriod: 245,
    },
    {
      date: 'May 19',
      fullDate: 'May 19, 2024',
      thisPeriod: 515,
      previousPeriod: 365,
    },
    {
      date: 'May 22',
      fullDate: 'May 22, 2024',
      thisPeriod: 480,
      previousPeriod: 315,
    },
    {
      date: 'May 24',
      fullDate: 'May 24, 2024',
      thisPeriod: 650,
      previousPeriod: 420,
    },
    {
      date: 'May 27',
      fullDate: 'May 27, 2024',
      thisPeriod: 525,
      previousPeriod: 380,
    },
    {
      date: 'May 28',
      fullDate: 'May 28, 2024',
      thisPeriod: 705,
      previousPeriod: 428,
    },
    {
      date: 'May 30',
      fullDate: 'May 30, 2024',
      thisPeriod: 640,
      previousPeriod: 375,
    },
    {
      date: 'Jun 1',
      fullDate: 'Jun 1, 2024',
      thisPeriod: 695,
      previousPeriod: 470,
    },
    {
      date: 'Jun 3',
      fullDate: 'Jun 3, 2024',
      thisPeriod: 510,
      previousPeriod: 340,
    },
    {
      date: 'Jun 6',
      fullDate: 'Jun 6, 2024',
      thisPeriod: 645,
      previousPeriod: 420,
    },
    {
      date: 'Jun 8',
      fullDate: 'Jun 8, 2024',
      thisPeriod: 580,
      previousPeriod: 330,
    },
    {
      date: 'Jun 10',
      fullDate: 'Jun 10, 2024',
      thisPeriod: 710,
      previousPeriod: 445,
    },
  ],
  Weekly: [
    {
      date: 'Wk 1',
      fullDate: 'May 12 – May 18',
      thisPeriod: 740,
      previousPeriod: 520,
    },
    {
      date: 'Wk 2',
      fullDate: 'May 19 – May 25',
      thisPeriod: 860,
      previousPeriod: 640,
    },
    {
      date: 'Wk 3',
      fullDate: 'May 26 – Jun 1',
      thisPeriod: 980,
      previousPeriod: 715,
    },
    {
      date: 'Wk 4',
      fullDate: 'Jun 2 – Jun 10',
      thisPeriod: 1092,
      previousPeriod: 790,
    },
  ],
  Monthly: [
    {
      date: 'Mar',
      fullDate: 'March 2024',
      thisPeriod: 2420,
      previousPeriod: 1980,
    },
    {
      date: 'Apr',
      fullDate: 'April 2024',
      thisPeriod: 2942,
      previousPeriod: 2310,
    },
    {
      date: 'May',
      fullDate: 'May 2024',
      thisPeriod: 3310,
      previousPeriod: 2680,
    },
    {
      date: 'Jun',
      fullDate: 'June 2024 (Est)',
      thisPeriod: 3672,
      previousPeriod: 2942,
    },
  ],
};

export const REVENUE_TREND_DATA: Record<Granularity, RevenueTrendPoint[]> = {
  Daily: [
    { date: 'May 12', fullDate: 'May 12, 2024', mrr: 6800, arr: 12600 },
    { date: 'May 14', fullDate: 'May 14, 2024', mrr: 8600, arr: 14500 },
    { date: 'May 17', fullDate: 'May 17, 2024', mrr: 8200, arr: 14700 },
    { date: 'May 19', fullDate: 'May 19, 2024', mrr: 10400, arr: 18100 },
    { date: 'May 22', fullDate: 'May 22, 2024', mrr: 9400, arr: 17400 },
    { date: 'May 25', fullDate: 'May 25, 2024', mrr: 9200, arr: 17900 },
    { date: 'May 27', fullDate: 'May 27, 2024', mrr: 10300, arr: 19500 },
    { date: 'May 29', fullDate: 'May 29, 2024', mrr: 9600, arr: 17700 },
    { date: 'Jun 1', fullDate: 'Jun 1, 2024', mrr: 10600, arr: 18200 },
    { date: 'Jun 3', fullDate: 'Jun 3, 2024', mrr: 10400, arr: 17700 },
    { date: 'Jun 5', fullDate: 'Jun 5, 2024', mrr: 11800, arr: 20400 },
    { date: 'Jun 7', fullDate: 'Jun 7, 2024', mrr: 10900, arr: 18400 },
    { date: 'Jun 9', fullDate: 'Jun 9, 2024', mrr: 11700, arr: 18100 },
    { date: 'Jun 10', fullDate: 'Jun 10, 2024', mrr: 12450, arr: 18900 },
  ],
  Weekly: [
    { date: 'Wk 1', fullDate: 'May 12 – May 18', mrr: 8400, arr: 14600 },
    { date: 'Wk 2', fullDate: 'May 19 – May 25', mrr: 9800, arr: 17800 },
    { date: 'Wk 3', fullDate: 'May 26 – Jun 1', mrr: 10600, arr: 18800 },
    { date: 'Wk 4', fullDate: 'Jun 2 – Jun 10', mrr: 12450, arr: 19600 },
  ],
  Monthly: [
    { date: 'Mar', fullDate: 'March 2024', mrr: 7900, arr: 13800 },
    { date: 'Apr', fullDate: 'April 2024', mrr: 9475, arr: 15900 },
    { date: 'May', fullDate: 'May 2024', mrr: 11120, arr: 17800 },
    { date: 'Jun', fullDate: 'June 2024', mrr: 12450, arr: 19400 },
  ],
};

export const USER_ACTIVITY_SEGMENTS: DonutSegment[] = [
  {
    name: 'New Users',
    value: 620,
    displayValue: '620',
    percentage: '49.7%',
    color: '#FF5A1F',
  },
  {
    name: 'Active Users',
    value: 342,
    displayValue: '342',
    percentage: '27.4%',
    color: '#7C3AED',
  },
  {
    name: 'Returning Users',
    value: 186,
    displayValue: '186',
    percentage: '14.9%',
    color: '#2563EB',
  },
  {
    name: 'Inactive Users',
    value: 74,
    displayValue: '74',
    percentage: '5.9%',
    color: '#22C55E',
  },
  {
    name: 'Churned Users',
    value: 26,
    displayValue: '26',
    percentage: '2.1%',
    color: '#EAB308',
  },
];

export const REVENUE_BREAKDOWN_SEGMENTS: DonutSegment[] = [
  {
    name: 'Premium Plan',
    value: 7840,
    displayValue: '$7,840',
    percentage: '62.9%',
    color: '#FF5A1F',
  },
  {
    name: 'Starter Plan',
    value: 3610,
    displayValue: '$3,610',
    percentage: '29.0%',
    color: '#3B82F6',
  },
  {
    name: 'Freemium Credits',
    value: 1000,
    displayValue: '$1,000',
    percentage: '8.1%',
    color: '#22C55E',
  },
];

export const LIVE_OVERVIEW_ITEMS: LiveMetricItem[] = [
  {
    id: 'online',
    label: 'Users Online',
    value: '23',
    iconBg: BG_BLUE,
    iconColor: TEXT_BLUE,
  },
  {
    id: 'generated',
    label: LABEL_QUOTES_GENERATED,
    subLabel: SUB_TODAY,
    value: '145',
    iconBg: BG_BLUE,
    iconColor: TEXT_BLUE,
  },
  {
    id: 'exported',
    label: LABEL_QUOTES_EXPORTED,
    subLabel: SUB_TODAY,
    value: '78',
    iconBg: BG_GREEN,
    iconColor: TEXT_GREEN,
  },
  {
    id: 'upgrades',
    label: 'Upgrades',
    subLabel: SUB_TODAY,
    value: '6',
    iconBg: BG_ORANGE,
    iconColor: TEXT_ORANGE,
  },
  {
    id: 'revenue',
    label: 'Revenue',
    subLabel: SUB_TODAY,
    value: '$812',
    iconBg: BG_AMBER,
    iconColor: TEXT_AMBER,
  },
];

export const CONVERSION_FUNNEL_BY_PERIOD: Record<PeriodFilter, FunnelStep[]> = {
  'This Period': [
    { id: 'visitors', label: 'Visitors', count: '12,456' },
    { id: 'signups', label: 'Signups', count: '1,248', rate: '10.0%' },
    {
      id: 'first-quote',
      label: 'First Quote Generated',
      count: '842',
      rate: '67.5%',
    },
    { id: 'exported', label: 'Quote Exported', count: '468', rate: '55.5%' },
    {
      id: 'upgrade-clicked',
      label: 'Upgrade Clicked',
      count: '186',
      rate: '39.7%',
    },
    {
      id: 'payment-success',
      label: 'Payment Success',
      count: '58',
      rate: '31.2%',
    },
  ],
  'Last Period': [
    { id: 'visitors', label: 'Visitors', count: '10,820' },
    { id: 'signups', label: 'Signups', count: '1,052', rate: '9.7%' },
    {
      id: 'first-quote',
      label: 'First Quote Generated',
      count: '684',
      rate: '65.0%',
    },
    { id: 'exported', label: 'Quote Exported', count: '372', rate: '54.4%' },
    {
      id: 'upgrade-clicked',
      label: 'Upgrade Clicked',
      count: '142',
      rate: '38.2%',
    },
    {
      id: 'payment-success',
      label: 'Payment Success',
      count: '44',
      rate: '31.0%',
    },
  ],
};

export const TOP_TRADES_BY_PERIOD: Record<PeriodFilter, TradeRankItem[]> = {
  'This Period': [
    {
      rank: 1,
      name: 'Plumbing',
      count: 1256,
      displayCount: '1,256',
      percentage: 34.2,
      displayPercentage: '34.2%',
    },
    {
      rank: 2,
      name: 'Electrical',
      count: 856,
      displayCount: '856',
      percentage: 23.3,
      displayPercentage: '23.3%',
    },
    {
      rank: 3,
      name: 'Carpentry',
      count: 642,
      displayCount: '642',
      percentage: 17.5,
      displayPercentage: '17.5%',
    },
    {
      rank: 4,
      name: 'Landscaping',
      count: 418,
      displayCount: '418',
      percentage: 11.4,
      displayPercentage: '11.4%',
    },
    {
      rank: 5,
      name: 'Roofing',
      count: 254,
      displayCount: '254',
      percentage: 6.9,
      displayPercentage: '6.9%',
    },
  ],
  'Last Period': [
    {
      rank: 1,
      name: 'Plumbing',
      count: 1012,
      displayCount: '1,012',
      percentage: 34.4,
      displayPercentage: '34.4%',
    },
    {
      rank: 2,
      name: 'Electrical',
      count: 694,
      displayCount: '694',
      percentage: 23.6,
      displayPercentage: '23.6%',
    },
    {
      rank: 3,
      name: 'Carpentry',
      count: 518,
      displayCount: '518',
      percentage: 17.6,
      displayPercentage: '17.6%',
    },
    {
      rank: 4,
      name: 'Landscaping',
      count: 340,
      displayCount: '340',
      percentage: 11.6,
      displayPercentage: '11.6%',
    },
    {
      rank: 5,
      name: 'Roofing',
      count: 205,
      displayCount: '205',
      percentage: 7.0,
      displayPercentage: '7.0%',
    },
  ],
};

export function formatDateRangeLabel(from: Date, to: Date): string {
  if (differenceInCalendarDays(to, from) === 0) {
    return format(from, 'MMM d, yyyy');
  }
  if (isSameYear(from, to)) {
    return `${format(from, 'MMM d')} – ${format(to, 'MMM d, yyyy')}`;
  }
  return `${format(from, 'MMM d, yyyy')} – ${format(to, 'MMM d, yyyy')}`;
}

export function formatShortCompareLabel(from: Date, to: Date): string {
  if (differenceInCalendarDays(to, from) === 0) {
    return `vs ${format(from, 'MMM d')}`;
  }
  return `vs ${format(from, 'MMM d')} – ${format(to, 'MMM d')}`;
}

export function getComparisonPeriod(
  from: Date,
  to: Date,
): {
  prevFrom: Date;
  prevTo: Date;
  compareLabel: string;
  shortCompare: string;
} {
  const spanDays = Math.max(1, differenceInCalendarDays(to, from) + 1);
  const prevTo = subDays(from, 1);
  const prevFrom = subDays(prevTo, spanDays - 1);
  return {
    prevFrom,
    prevTo,
    compareLabel: formatDateRangeLabel(prevFrom, prevTo),
    shortCompare: formatShortCompareLabel(prevFrom, prevTo),
  };
}

export function getKpiMetricsForRange(from: Date, to: Date): KpiMetric[] {
  const days = Math.max(1, differenceInCalendarDays(to, from) + 1);
  const scale = days / 30;
  const { shortCompare } = getComparisonPeriod(from, to);

  const totalUsers = Math.max(12, Math.round(1248 * scale));
  const quotesGenerated = Math.max(28, Math.round(3672 * scale));
  const quotesExported = Math.max(14, Math.round(1890 * scale));
  const cancelRate = Math.max(
    1.8,
    Math.min(7.5, Number((4.2 + ((days % 7) - 3) * 0.15).toFixed(1))),
  );

  return buildKpiMetrics(shortCompare, [
    [totalUsers.toLocaleString(), `${(14.2 + (days % 9) * 0.8).toFixed(1)}%`],
    [
      quotesGenerated.toLocaleString(),
      `${(18.5 + (days % 11) * 0.9).toFixed(1)}%`,
    ],
    [
      quotesExported.toLocaleString(),
      `${(16.0 + (days % 10) * 0.8).toFixed(1)}%`,
    ],
    ['$12,450', `${(22.4 + (days % 8) * 1.4).toFixed(1)}%`],
    ['342', `${(11.8 + (days % 7) * 0.9).toFixed(1)}%`],
    [`${cancelRate.toFixed(1)}%`, `${(0.6 + (days % 5) * 0.2).toFixed(1)}pp`],
  ]);
}

function buildStepDates(
  from: Date,
  to: Date,
  granularity: Granularity,
): Date[] {
  const totalDays = Math.max(1, differenceInCalendarDays(to, from) + 1);
  const targetPoints =
    granularity === 'Daily'
      ? Math.min(14, totalDays)
      : granularity === 'Weekly'
        ? Math.max(4, Math.min(8, Math.ceil(totalDays / 7)))
        : Math.max(4, Math.min(12, Math.ceil(totalDays / 30)));

  if (targetPoints <= 1) return [to];

  const dates: Date[] = [];
  for (let i = 0; i < targetPoints; i++) {
    const offset = Math.round((i / (targetPoints - 1)) * (totalDays - 1));
    dates.push(addDays(from, offset));
  }
  return dates;
}

export function getQuotesTrendForRange(
  from: Date,
  to: Date,
  granularity: Granularity,
): QuotesTrendPoint[] {
  const baseSeries = QUOTES_TREND_DATA[granularity];
  const dates = buildStepDates(from, to, granularity);

  return dates.map((d, idx) => {
    const base = baseSeries[idx % baseSeries.length];
    const seed = (d.getDate() * 7 + d.getMonth() * 13) % 19;
    const jitter = 0.92 + seed * 0.01;
    const labelFormat = granularity === 'Monthly' ? 'MMM yy' : 'MMM d';

    return {
      date: format(d, labelFormat),
      fullDate: format(d, 'MMM d, yyyy'),
      thisPeriod: Math.round(base.thisPeriod * jitter),
      previousPeriod: Math.round(base.previousPeriod * jitter),
    };
  });
}

export function getRevenueTrendForRange(
  from: Date,
  to: Date,
  granularity: Granularity,
): RevenueTrendPoint[] {
  const baseSeries = REVENUE_TREND_DATA[granularity];
  const dates = buildStepDates(from, to, granularity);

  return dates.map((d, idx) => {
    const base = baseSeries[idx % baseSeries.length];
    const seed = (d.getDate() * 5 + d.getMonth() * 11) % 15;
    const jitter = 0.95 + seed * 0.008;
    const labelFormat = granularity === 'Monthly' ? 'MMM yy' : 'MMM d';

    return {
      date: format(d, labelFormat),
      fullDate: format(d, 'MMM d, yyyy'),
      mrr: Math.round(base.mrr * jitter),
      arr: Math.round(base.arr * jitter),
    };
  });
}

export const RECENT_ACTIVITIES: RecentActivityItem[] = [
  {
    id: 'act-1',
    type: 'signup',
    title: 'New User Signup',
    subtitle: 'Tom Smith',
    timeAgo: '2 sec ago',
  },
  {
    id: 'act-2',
    type: 'generated',
    title: 'Quote Generated',
    subtitle: 'Bathroom Renovation',
    timeAgo: '10 sec ago',
  },
  {
    id: 'act-3',
    type: 'exported',
    title: 'Quote Exported',
    subtitle: 'Quote #Q-2024-0156',
    timeAgo: '25 sec ago',
  },
  {
    id: 'act-4',
    type: 'upgrade',
    title: 'Subscription Upgrade',
    subtitle: 'Sarah Johnson',
    timeAgo: '1 min ago',
  },
  {
    id: 'act-5',
    type: 'payment',
    title: 'Payment Success',
    subtitle: 'Premium Plan',
    timeAgo: '2 min ago',
  },
  {
    id: 'act-6',
    type: 'generated',
    title: 'Quote Generated',
    subtitle: 'Switchboard Upgrade',
    timeAgo: '6 min ago',
  },
  {
    id: 'act-7',
    type: 'exported',
    title: 'Quote Exported',
    subtitle: 'Quote #Q-2024-0155',
    timeAgo: '11 min ago',
  },
  {
    id: 'act-8',
    type: 'signup',
    title: 'New User Signup',
    subtitle: 'Liam O’Connor',
    timeAgo: '18 min ago',
  },
];
