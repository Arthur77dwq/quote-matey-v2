import { Template } from '@/types/dashboard/template';

const basic: Template = {
  id: 'basic-template-001',
  meta: {
    name: 'basic',
    img: '/images/demoQuotes/basic-template.png',
  },
  style: {
    h1: 'text-lg font-bold text-neutral-900',
    h2: 'mb-3 flex items-center gap-2 text-sm font-bold text-neutral-800',
    p: 'text-xs leading-relaxed text-neutral-600',
    hr: 'my-4 border-neutral-200',
    table: 'w-full min-w-full border-collapse text-xs',
    thead: 'border-b border-neutral-200',
    tbody: 'divide-y divide-neutral-200',
    tr: '',
    th: '!px-2 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-neutral-500 first:pl-0 last:text-right last:pr-0',
    td: '!px-2 py-2 text-neutral-600 first:pl-0 last:text-right last:pr-0',
    strong: 'font-bold text-neutral-900',
    ul: 'my-2 list-disc space-y-1 pl-4 text-xs text-neutral-600',
    li: 'text-xs leading-relaxed text-neutral-600',
  },
};

const modern: Template = {
  id: 'modren-template-002',
  meta: {
    name: 'modern',
    img: '/images/demoQuotes/modern-template.png',
  },
  style: {
    h1: 'text-xl font-semibold tracking-tight text-neutral-950',
    h2: 'mb-4 border-l-2 border-blue-500 pl-3 text-sm font-semibold text-neutral-900',
    p: 'text-sm leading-6 text-neutral-600',
    hr: 'my-5 border-neutral-100',
    table: 'w-full min-w-full border-separate border-spacing-0 text-sm',
    thead: 'bg-neutral-50',
    tbody: 'divide-y divide-neutral-100',
    tr: 'transition-colors hover:bg-neutral-50/70',
    th: '!px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-neutral-500 first:rounded-l-md last:rounded-r-md last:text-right',
    td: '!px-3 py-3 text-neutral-700 first:font-medium last:text-right',
    strong: 'font-semibold text-neutral-950',
    ul: 'my-3 list-disc space-y-2 pl-5 text-sm text-neutral-600',
    li: 'leading-6',
  },
};

const professional: Template = {
  id: 'professional-template-003',
  meta: {
    name: 'professional',
    img: '/images/demoQuotes/professional-template.png',
  },
  style: {
    h1: 'border-b border-neutral-300 pb-3 text-xl font-bold tracking-tight text-neutral-950',
    h2: 'mb-3 mt-5 border-b border-neutral-200 pb-2 text-sm font-bold text-neutral-900',
    p: 'text-xs leading-5 text-neutral-700',
    hr: 'my-4 border-neutral-300',
    table: 'w-full min-w-full border-collapse text-xs',
    thead: 'border-y border-neutral-300 bg-neutral-50',
    tbody: '',
    tr: 'border-b border-neutral-200',
    th: '!px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wide text-neutral-700 first:pl-0 last:text-right last:pr-0',
    td: '!px-3 py-2 text-neutral-700 first:pl-0 last:text-right last:pr-0',
    strong: 'font-bold text-neutral-950',
    ul: 'my-2 list-disc space-y-1 pl-4 text-xs text-neutral-700',
    li: 'leading-5',
  },
};

export const TEMPLATE = {
  basic,
  modern,
  professional,
};
