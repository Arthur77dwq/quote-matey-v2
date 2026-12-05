'use client';
import { QuoteStatus } from '@prisma/client';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Ellipsis,
  FileDown,
  Filter,
  Layers,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';

import { getMarkdownComponents } from '@/components/dashboard/mdComponents';
import { Status, StatusSelector } from '@/components/dashboard/statusLable';
import { Icon } from '@/components/icon';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { SelectInput } from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { TEMPLATE } from '@/constant/quote/templates';
import { usePage } from '@/context/PageContext';
import { cn } from '@/lib/utils';
import {
  copySelectedQuote,
  exportSelectedQuote,
  markSelectedQuoteAsSent,
} from '@/lib/utils/quote';
import { QuoteType } from '@/types/dashboard';
import {
  MarkdownTemplate,
  Template,
  TemplateMeta,
} from '@/types/dashboard/template';

import { HEADER, MATERIALS, QUOTE_TABS, QuoteRecord, QUOTES } from './data';

function generateQuoteCopyId(quoteId: string) {
  return `${quoteId}-copy-${Date.now()}`;
}

type MaterialItem = { id: string; name: string; price: string };
type PricingRow = { label: string; value: string };

type QuoteSections = {
  jobScope: string;
  labourRate: string;
  labourHours: string;
  labourCost: string;
  materials: MaterialItem[];
  materialsTotal: string;
  pricingRows: PricingRow[];
  pricingTotal: string;
  customerMessage: string;
};

const DEFAULT_SECTIONS: QuoteSections = {
  jobScope:
    'Supply and install new tiles, shower, vanity and toilet in small bathroom. Includes waterproofing, plumbing, and cleanup.',
  labourRate: '2 × Plumbers @ $110/hr',
  labourHours: '12 – 16 hours',
  labourCost: '$1,320 – $1,760',
  materials: MATERIALS.map(([name, price], index) => ({
    id: `material-${index}`,
    name,
    price,
  })),
  materialsTotal: '$3,150 – $4,200',
  pricingRows: [
    { label: 'Labour', value: '$1,320 – $1,760' },
    { label: 'Materials', value: '$3,150 – $4,200' },
    { label: 'Sub Total (ex. GST)', value: '$4,470 – $5,960' },
    { label: 'GST (10%)', value: '$447 – $596' },
  ],
  pricingTotal: '$4,917 – $6,556',
  customerMessage:
    'Thanks for the opportunity!\nWe pride ourselves on quality workmanship and reliable service. If you have any questions, just let us know.',
};

const fieldClass =
  'w-full rounded-md border border-[#DFE3E8] bg-white px-2 py-1.5 text-overline text-[#20242A] outline-none focus:border-[#FF5A1F]';

function QuoteRow({
  quote,
  selected,
  menuOpen,
  onSelect,
  onDuplicate,
  onMarkSent,
  onToggleMenu,
}: {
  quote: QuoteRecord;
  selected: boolean;
  menuOpen: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onMarkSent: () => void;
  onToggleMenu: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onSelect();
      }}
      aria-pressed={selected}
      className={cn(
        'w-full border-b border-[#E8EAED] px-3 py-3 text-left transition-colors',
        'flex flex-col gap-2.5 sm:grid sm:min-h-[5.5rem] sm:grid-cols-[minmax(8rem,1fr)_4rem_5.5rem_4rem_1.75rem] md:grid-cols-[minmax(10rem,1fr)_4rem_6.5rem_4.25rem_1.75rem] sm:items-center sm:gap-2 min-[1450px]:grid-cols-[minmax(13rem,1fr)_4.75rem_7.5rem_5.25rem_1.75rem] min-[1450px]:gap-3',
        selected
          ? 'rounded-lg border border-[#FF8B5B] bg-[#FFF8F4] shadow-[0_0_0_1px_rgba(255,139,91,0.12)]'
          : 'hover:bg-neutral-50',
      )}
    >
      {/* Mobile-only view (< sm) */}
      <div className="flex sm:hidden items-start gap-3">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-neutral-100">
          <Image
            src={quote.image}
            alt=""
            fill
            sizes="56px"
            className="object-cover"
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <strong className="truncate text-[0.8125rem] font-semibold text-[#20242A]">
              {quote.title}
            </strong>
            <span className="relative shrink-0">
              <button
                type="button"
                aria-label={`Actions for ${quote.title}`}
                aria-expanded={menuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleMenu();
                }}
                className="flex size-7 items-center justify-center rounded-md bg-white text-[#5E6670] shadow-sm transition hover:bg-[#F3F5F7]"
              >
                <Ellipsis className="size-4" />
              </button>
              {menuOpen && (
                <span className="absolute right-0 top-8 z-30 w-36 rounded-lg border border-[#E0E4E8] bg-white p-1 shadow-lg">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect();
                      onToggleMenu();
                    }}
                    className="w-full rounded-md px-2 py-1.5 text-left text-overline hover:bg-[#F5F7F9]"
                  >
                    Open quote
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDuplicate();
                      onToggleMenu();
                    }}
                    className="w-full rounded-md px-2 py-1.5 text-left text-overline hover:bg-[#F5F7F9]"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onMarkSent();
                      onToggleMenu();
                    }}
                    className="w-full rounded-md px-2 py-1.5 text-left text-overline hover:bg-[#F5F7F9]"
                  >
                    Mark as sent
                  </button>
                </span>
              )}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-overline text-[#68717D]">
            <span>ID: {quote.jobId}</span>
            <span>•</span>
            <span className="truncate">{quote.customer}</span>
          </div>
        </div>
      </div>

      <div className="flex sm:hidden items-center justify-between pt-1 border-t border-[#F0F2F5] text-overline">
        <Status status={quote.status} />
        <div className="text-center">
          <strong className="block text-[0.8125rem] font-semibold text-[#20242A]">
            {quote.price}
          </strong>
          <span className="block text-[0.625rem] text-[#68717D]">
            {quote.hours}
          </span>
        </div>
        <div className="text-right text-[#68717D] text-[0.625rem] leading-4">
          <span className="block">{quote.date}</span>
          <span className="block">{quote.time}</span>
        </div>
      </div>

      {/* Tablet & Desktop view (>= sm) */}
      <span className="hidden sm:flex min-w-0 items-center gap-3">
        <span className="relative size-16 shrink-0 overflow-hidden rounded-md bg-neutral-100">
          <Image
            src={quote.image}
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        </span>
        <span className="min-w-0">
          <strong className="block truncate text-[0.8125rem] font-semibold text-[#20242A]">
            {quote.title}
          </strong>
          <span className="mt-1 block text-overline text-[#68717D]">
            ID: {quote.jobId}
          </span>
          <span className="mt-0.5 block truncate text-overline text-[#68717D]">
            {quote.customer}
          </span>
        </span>
      </span>
      <span className="hidden sm:inline-flex">
        <Status status={quote.status} />
      </span>
      <span className="hidden sm:block text-center">
        <strong className="block text-[0.8125rem] font-semibold text-[#20242A]">
          {quote.price}
        </strong>
        <span className="mt-1 block text-overline text-[#68717D]">
          {quote.hours}
        </span>
      </span>
      <span className="hidden sm:block text-right text-overline leading-5 text-[#68717D]">
        <span className="block">{quote.date}</span>
        <span className="block">{quote.time}</span>
      </span>
      <span className="relative hidden sm:flex justify-end">
        <button
          type="button"
          aria-label={`Actions for ${quote.title}`}
          aria-expanded={menuOpen}
          onClick={(event) => {
            event.stopPropagation();
            onToggleMenu();
          }}
          className="flex size-7 items-center justify-center rounded-md bg-white text-[#5E6670] shadow-sm transition hover:bg-[#F3F5F7]"
        >
          <Ellipsis className="size-4" />
        </button>
        {menuOpen && (
          <span className="absolute right-0 top-8 z-20 w-35 rounded-lg border border-[#E0E4E8] bg-white p-1 shadow-lg">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onSelect();
                onToggleMenu();
              }}
              className="w-full rounded-md px-2 py-1.5 text-left text-overline hover:bg-[#F5F7F9]"
            >
              Open quote
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onDuplicate();
                onToggleMenu();
              }}
              className="w-full rounded-md px-2 py-1.5 text-left text-overline hover:bg-[#F5F7F9]"
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onMarkSent();
                onToggleMenu();
              }}
              className="w-full rounded-md px-2 py-1.5 text-left text-overline hover:bg-[#F5F7F9]"
            >
              Mark as sent
            </button>
          </span>
        )}
      </span>
    </div>
  );
}

function SectionNumber({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded bg-[#68717D] text-[0.625rem] font-bold text-white">
      {children}
    </span>
  );
}

function DetailHeading({
  number,
  children,
  editing,
  onEdit,
}: {
  number: number;
  children: string;
  editing: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <SectionNumber>{number}</SectionNumber>
      <h3 className="text-[0.8125rem] font-semibold text-[#292D32]">
        {children}
      </h3>
      <button
        type="button"
        aria-label={editing ? `Cancel editing ${children}` : `Edit ${children}`}
        aria-pressed={editing}
        onClick={onEdit}
        className={cn(
          'flex size-5 items-center justify-center rounded transition hover:bg-[#F0F2F4] hover:text-[#4E5661]',
          editing ? 'bg-[#FFF1EA] text-[#FF5A1F]' : 'text-[#8A919B]',
        )}
      >
        {editing ? <X className="size-3" /> : <Pencil className="size-3" />}
      </button>
    </div>
  );
}

function EditorFooter({
  onCancel,
  onSave,
  saveDisabled = false,
}: {
  onCancel: () => void;
  onSave: () => void;
  saveDisabled?: boolean;
}) {
  return (
    <div className="mt-3 flex justify-end gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="h-7 rounded-md border border-[#DFE3E8] px-3 text-overline font-semibold text-[#4E5661] hover:bg-[#F5F7F9]"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={saveDisabled}
        className="h-7 rounded-md bg-[#FF4F12] px-3 text-overline font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        Save
      </button>
    </div>
  );
}

function LabeledField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.625rem] font-semibold text-[#68717D]">
        {label}
      </span>
      {children}
    </label>
  );
}

function TextSectionEditor({
  label,
  value,
  onSave,
  onCancel,
}: {
  label: string;
  value: string;
  onSave: (value: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(value);

  return (
    <div className="mt-2">
      <textarea
        aria-label={label}
        rows={5}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className={cn(fieldClass, 'resize-none leading-[1.45]')}
      />
      <EditorFooter
        onCancel={onCancel}
        onSave={() => onSave(draft.trim())}
        saveDisabled={!draft.trim()}
      />
    </div>
  );
}

function LabourEditor({
  rate,
  hours,
  cost,
  onSave,
  onCancel,
}: {
  rate: string;
  hours: string;
  cost: string;
  onSave: (values: { rate: string; hours: string; cost: string }) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState({ rate, hours, cost });
  const update = (key: keyof typeof draft, value: string) =>
    setDraft((current) => ({ ...current, [key]: value }));

  return (
    <div className="mt-2 space-y-2">
      <LabeledField label="Crew & rate">
        <input
          value={draft.rate}
          onChange={(event) => update('rate', event.target.value)}
          className={fieldClass}
        />
      </LabeledField>
      <div className="grid grid-cols-2 gap-2">
        <LabeledField label="Hours">
          <input
            value={draft.hours}
            onChange={(event) => update('hours', event.target.value)}
            className={fieldClass}
          />
        </LabeledField>
        <LabeledField label="Labour cost">
          <input
            value={draft.cost}
            onChange={(event) => update('cost', event.target.value)}
            className={fieldClass}
          />
        </LabeledField>
      </div>
      <EditorFooter
        onCancel={onCancel}
        onSave={() =>
          onSave({
            rate: draft.rate.trim(),
            hours: draft.hours.trim(),
            cost: draft.cost.trim(),
          })
        }
        saveDisabled={
          !draft.rate.trim() || !draft.hours.trim() || !draft.cost.trim()
        }
      />
    </div>
  );
}

function MaterialsEditor({
  materials,
  total,
  onSave,
  onCancel,
}: {
  materials: MaterialItem[];
  total: string;
  onSave: (materials: MaterialItem[], total: string) => void;
  onCancel: () => void;
}) {
  const [rows, setRows] = useState(materials);
  const [draftTotal, setDraftTotal] = useState(total);

  const updateRow = (id: string, key: 'name' | 'price', value: string) =>
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [key]: value } : row)),
    );
  const removeRow = (id: string) =>
    setRows((current) => current.filter((row) => row.id !== id));
  const addRow = () =>
    setRows((current) => [
      ...current,
      { id: crypto.randomUUID(), name: '', price: '' },
    ]);

  const cleaned = rows
    .filter((row) => row.name.trim())
    .map((row) => ({
      ...row,
      name: row.name.trim(),
      price: row.price.trim(),
    }));

  return (
    <div className="mt-2 space-y-2">
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[minmax(0,1fr)_5.5rem_1.75rem] sm:grid-cols-[minmax(0,1fr)_7.5rem_1.75rem] items-center gap-2"
        >
          <input
            aria-label="Material name"
            placeholder="Material"
            value={row.name}
            onChange={(event) => updateRow(row.id, 'name', event.target.value)}
            className={fieldClass}
          />
          <input
            aria-label="Material price"
            placeholder="$0 – $0"
            value={row.price}
            onChange={(event) => updateRow(row.id, 'price', event.target.value)}
            className={fieldClass}
          />
          <button
            type="button"
            aria-label={`Remove ${row.name || 'material'}`}
            onClick={() => removeRow(row.id)}
            className="flex size-7 items-center justify-center rounded-md text-[#8A919B] hover:bg-[#FDECEC] hover:text-[#D93025]"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addRow}
        className="flex items-center gap-1.5 text-overline font-semibold text-[#FF5A1F]"
      >
        <Plus className="size-3.5" /> Add material
      </button>
      <LabeledField label="Total materials">
        <input
          value={draftTotal}
          onChange={(event) => setDraftTotal(event.target.value)}
          className={fieldClass}
        />
      </LabeledField>
      <EditorFooter
        onCancel={onCancel}
        onSave={() => onSave(cleaned, draftTotal.trim())}
        saveDisabled={!draftTotal.trim()}
      />
    </div>
  );
}

function PricingEditor({
  rows,
  total,
  onSave,
  onCancel,
}: {
  rows: PricingRow[];
  total: string;
  onSave: (rows: PricingRow[], total: string) => void;
  onCancel: () => void;
}) {
  const [draftRows, setDraftRows] = useState(rows);
  const [draftTotal, setDraftTotal] = useState(total);

  const updateRow = (label: string, value: string) =>
    setDraftRows((current) =>
      current.map((row) => (row.label === label ? { ...row, value } : row)),
    );

  return (
    <div className="mt-2 space-y-2">
      {draftRows.map((row) => (
        <LabeledField key={row.label} label={row.label}>
          <input
            value={row.value}
            onChange={(event) => updateRow(row.label, event.target.value)}
            className={fieldClass}
          />
        </LabeledField>
      ))}
      <LabeledField label="Total (inc. GST)">
        <input
          value={draftTotal}
          onChange={(event) => setDraftTotal(event.target.value)}
          className={fieldClass}
        />
      </LabeledField>
      <EditorFooter
        onCancel={onCancel}
        onSave={() =>
          onSave(
            draftRows.map((row) => ({ ...row, value: row.value.trim() })),
            draftTotal.trim(),
          )
        }
        saveDisabled={
          !draftTotal.trim() || draftRows.some((row) => !row.value.trim())
        }
      />
    </div>
  );
}

export function QuoteActions({
  onCopy,
  onExport,
  onMarkSent,
}: {
  onCopy: () => void;
  onExport: () => void;
  onMarkSent: () => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white p-3">
      <h3 className="mb-3 text-[0.8125rem] font-semibold">Actions</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2">
        <button
          type="button"
          onClick={onExport}
          className="cursor-pointer flex h-8 w-full items-center justify-center gap-1.5 sm:gap-2 rounded-md bg-[#FF4F12] text-overline font-semibold text-white transition hover:bg-[#e0450f]"
        >
          <FileDown className="size-3.5" /> Export PDF
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="cursor-pointer flex h-8 w-full items-center justify-center gap-1.5 sm:gap-2 rounded-md border border-[#DFE3E8] text-overline font-semibold transition hover:bg-neutral-50"
        >
          <Copy className="size-3.5" /> Copy Quote
        </button>
        <button
          type="button"
          onClick={onMarkSent}
          className="cursor-pointer flex h-8 w-full items-center justify-center gap-1.5 sm:gap-2 rounded-md border border-[#DFE3E8] text-overline font-semibold transition hover:bg-neutral-50"
        >
          <Send className="size-3.5" /> Mark as Sent
        </button>
        <button
          type="button"
          onClick={() => setMoreOpen((current) => !current)}
          aria-expanded={moreOpen}
          className="cursor-pointer flex h-8 w-full items-center justify-center gap-1.5 sm:gap-2 rounded-md border border-[#DFE3E8] text-overline font-semibold transition hover:bg-neutral-50"
        >
          <Ellipsis className="size-3.5" /> More Actions
        </button>
      </div>
      {moreOpen && (
        <p className="mt-2 rounded-md border border-[#DFE3E8] bg-[#F8F9FA] p-2 text-[0.625rem] leading-4 text-[#68717D]">
          Archive, delete, share actions connect with quote backend later.
        </p>
      )}
    </div>
  );
}

export function QuoteHealth() {
  const items = [
    'Scope defined',
    'Labour estimated',
    'Materials added',
    'Pricing set',
    'Customer message',
  ];

  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white p-3">
      <h3 className="mb-3 text-[0.8125rem] font-semibold">Quote Health</h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-center justify-between text-[0.625rem] text-[#535B66]"
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-3 text-[#33B55C]" /> {item}
            </span>
            <CheckCircle2 className="size-3 text-[#33B55C]" />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[0.625rem] font-semibold">
        100% Complete
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E8F4EB]">
        <div className="h-full w-full rounded-full bg-[#2DB153]" />
      </div>
    </div>
  );
}

export function JobDetails({ quote }: { quote: QuoteRecord }) {
  const images = [
    '/images/LandingPageImages/mKkLAF31DUtBRHKXlDoILV9RDc.jpg',
    '/images/LandingPageImages/lSZuKptayJeB4Xcw10qjE7IisQw.png',
    '/images/plumber2.png',
  ];

  return (
    <div className="rounded-xl border border-[#E8EAED] bg-white p-3">
      <h3 className="mb-3 text-[0.8125rem] font-semibold">Job Details</h3>
      <dl className="space-y-3 text-[0.625rem]">
        <div>
          <dt className="font-semibold">Type</dt>
          <dd className="mt-0.5 text-[#68717D]">{quote.type}</dd>
        </div>
        <div>
          <dt className="font-semibold">Property</dt>
          <dd className="mt-0.5 text-[#68717D]">{quote.property}</dd>
        </div>
        <div>
          <dt className="font-semibold">Location</dt>
          <dd className="mt-0.5 leading-4 text-[#68717D]">{quote.location}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[0.625rem] font-semibold">Photos</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {images.map((image, index) => (
          <div
            key={image}
            className="relative aspect-square overflow-hidden rounded-md bg-neutral-100"
          >
            <Image
              src={image}
              alt=""
              fill
              sizes="60px"
              className="object-cover"
            />
            {index === 2 && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-overline font-semibold text-white">
                +2
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PreDefineStructureQuotePreview({
  editingSection,
  toggleSection,
  closeEditor,
  saveSection,
  sections,
}: {
  editingSection: number | null;
  toggleSection: (section: number) => void;
  closeEditor: () => void;
  saveSection: (patch: Partial<QuoteSections>, message: string) => void;
  sections: QuoteSections;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E8EAED] bg-white">
      <div className="border-b border-[#E8EAED] p-3">
        <DetailHeading
          number={1}
          editing={editingSection === 1}
          onEdit={() => toggleSection(1)}
        >
          Job Scope
        </DetailHeading>
        {editingSection === 1 ? (
          <TextSectionEditor
            label="Job scope"
            value={sections.jobScope}
            onCancel={closeEditor}
            onSave={(jobScope) =>
              saveSection({ jobScope }, 'Job scope updated.')
            }
          />
        ) : (
          <p className="mt-2 text-overline leading-[1.45] text-[#4E5661]">
            {sections.jobScope}
          </p>
        )}
      </div>

      <div className="border-b border-[#E8EAED] p-3">
        <DetailHeading
          number={2}
          editing={editingSection === 2}
          onEdit={() => toggleSection(2)}
        >
          Labour Estimate
        </DetailHeading>
        {editingSection === 2 ? (
          <LabourEditor
            rate={sections.labourRate}
            hours={sections.labourHours}
            cost={sections.labourCost}
            onCancel={closeEditor}
            onSave={({ rate, hours, cost }) =>
              saveSection(
                {
                  labourRate: rate,
                  labourHours: hours,
                  labourCost: cost,
                },
                'Labour estimate updated.',
              )
            }
          />
        ) : (
          <div className="mt-2 flex items-center justify-between text-overline">
            <span>{sections.labourRate}</span>
            <span className="text-right">
              <strong className="block text-[#2FAE54]">
                {sections.labourHours}
              </strong>
              <span className="mt-1 block font-semibold">
                {sections.labourCost}
              </span>
            </span>
          </div>
        )}
      </div>

      <div className="border-b border-[#E8EAED] p-3">
        <DetailHeading
          number={3}
          editing={editingSection === 3}
          onEdit={() => toggleSection(3)}
        >
          Materials
        </DetailHeading>
        {editingSection === 3 ? (
          <MaterialsEditor
            materials={sections.materials}
            total={sections.materialsTotal}
            onCancel={closeEditor}
            onSave={(materials, materialsTotal) =>
              saveSection({ materials, materialsTotal }, 'Materials updated.')
            }
          />
        ) : (
          <>
            <div className="mt-2 space-y-2">
              {sections.materials.map((material) => (
                <div
                  key={material.id}
                  className="flex items-center justify-between text-overline"
                >
                  <span className="flex items-center gap-2 text-[#4E5661]">
                    <span className="grid size-3 grid-cols-2 gap-px">
                      <i className="rounded-[1px] bg-[#8A929D]" />
                      <i className="rounded-[1px] bg-[#8A929D]" />
                      <i className="rounded-[1px] bg-[#8A929D]" />
                      <i className="rounded-[1px] bg-[#8A929D]" />
                    </span>
                    {material.name}
                  </span>
                  <strong>{material.price}</strong>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#EEF0F2] pt-3 text-overline font-semibold">
              <span>Total Materials</span>
              <span className="text-[#2FAE54]">{sections.materialsTotal}</span>
            </div>
          </>
        )}
      </div>

      <div className="border-b border-[#E8EAED] p-3">
        <DetailHeading
          number={4}
          editing={editingSection === 4}
          onEdit={() => toggleSection(4)}
        >
          Pricing Summary
        </DetailHeading>
        {editingSection === 4 ? (
          <PricingEditor
            rows={sections.pricingRows}
            total={sections.pricingTotal}
            onCancel={closeEditor}
            onSave={(pricingRows, pricingTotal) =>
              saveSection(
                { pricingRows, pricingTotal },
                'Pricing summary updated.',
              )
            }
          />
        ) : (
          <div className="mt-2 space-y-1.5 text-overline">
            {sections.pricingRows.map((row) => (
              <div key={row.label} className="flex justify-between">
                <span>{row.label}</span>
                <strong>{row.value}</strong>
              </div>
            ))}
            <div className="flex justify-between pt-1 font-semibold text-[#2FAE54]">
              <span>Total (inc. GST)</span>
              <span>{sections.pricingTotal}</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-3">
        <DetailHeading
          number={5}
          editing={editingSection === 5}
          onEdit={() => toggleSection(5)}
        >
          Customer Message
        </DetailHeading>
        {editingSection === 5 ? (
          <TextSectionEditor
            label="Customer message"
            value={sections.customerMessage}
            onCancel={closeEditor}
            onSave={(customerMessage) =>
              saveSection({ customerMessage }, 'Customer message updated.')
            }
          />
        ) : (
          <p className="mt-2 whitespace-pre-line text-overline leading-[1.55] text-[#4E5661]">
            {sections.customerMessage}
          </p>
        )}
      </div>
    </div>
  );
}

export function QuotePreview({
  ref,
  editingSection,
  toggleSection,
  closeEditor,
  saveSection,
  sections,
  job,
  style,
}: {
  ref: RefObject<HTMLDivElement | null>;
  style?: MarkdownTemplate;
  editingSection?: number | null;
  toggleSection?: (section: number) => void;
  closeEditor?: () => void;
  saveSection?: (patch: Partial<QuoteSections>, message: string) => void;
  sections?: QuoteSections;
  job?: {
    title: string;
    quote: QuoteType;
    changeQuoteStatus: (status: QuoteStatus) => void;
    changeQuote: ({ prev, value }: { prev: string; value: string }) => void;
  };
}) {
  const { action, printAble } = usePage();
  const [editable, setEditable] = useState(false);

  const modes = useMemo(
    () => [
      { label: 'Edit', value: 'edit' },
      { label: 'Preview', value: 'preview' },
    ],
    [],
  );
  const [mode, setMode] = useState<{ label: string; value: string }>(
    modes.filter((mode) => mode.value === 'preview')[0],
  );

  const changeMode = useCallback(async () => {
    const currentIndex = modes.findIndex((m) => m.value === mode.value);
    setMode(modes[currentIndex === 0 ? currentIndex + 1 : currentIndex - 1]);
  }, [modes, mode.value]);

  const modeChangeHandler = async (mode: string) => {
    switch (mode) {
      case 'edit':
        await changeMode();
        setEditable(true);
        break;
      case 'preview':
        await changeMode();
        setEditable(false);
        break;
    }
  };

  useEffect(() => {
    const handleKeyDown = async (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'e') {
        event.preventDefault();
        if (mode) {
          await changeMode();
          setEditable((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, modes, changeMode]);

  if (sections === undefined && job && style) {
    return (
      <div className="flex h-full pb-25 min-h-0 w-full flex-1 flex-col gap-3 scrollbar-thumb-neutral-200/10 scroll-smooth scrollbar-none overflow-y-scroll rounded-xl border border-[#E8EAED] bg-white p-3">
        <div className="h-fit flex flex-col gap-1 rounded-xl border border-[#E8EAED] bg-white p-3">
          <div className="flex flex-row-reverse justify-between">
            <div className="flex flex-col items-end">
              <SelectInput
                className="w-fit border-none shadow-none text-[0.625rem]"
                onChange={modeChangeHandler}
                items={modes}
                value={mode}
                defaultValue="preview"
              />
              {job.quote.status && (
                <StatusSelector
                  className="text-xs font-semibold"
                  {...{
                    options: [
                      { label: 'DRAFT', value: 'DRAFT' },
                      { label: 'APPROVED', value: 'APPROVED' },
                      { label: 'SENT', value: 'SENT' },
                      { label: 'ACCEPTED', value: 'ACCEPTED' },
                      { label: 'READY', value: 'READY' },
                      { label: 'VIEWED', value: 'VIEWED' },
                      { label: 'EXPIRED', value: 'EXPIRED' },
                      { label: 'REJECTED', value: 'REJECTED' },
                    ],
                    quote: job.quote,
                    onChange: (value) =>
                      job.changeQuoteStatus(value as QuoteStatus),
                  }}
                />
              )}
            </div>
            <div className="flex items-center gap-0 w-fit lg:hidden">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    className="w-fit p-px cursor-pointer"
                    onClick={() =>
                      action.onExport({
                        ref: printAble.ref,
                        title: job.title,
                      })
                    }
                  >
                    <Icon name="FileDown" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="bg-white shadow">
                  Export PDF
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    className="w-fit p-px cursor-pointer"
                    onClick={() => action.onCopy()}
                  >
                    <Icon name="Copy" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="bg-white shadow">
                  Copy Quote
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    className="w-fit p-px cursor-pointer"
                    onClick={() => action.onMarkSent()}
                  >
                    <Icon name="Send" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="bg-white shadow">
                  Mark as Sent
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button className="w-fit p-px cursor-pointer">
                    <Icon name="Ellipsis" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent className="bg-white shadow">
                  More Actions
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
          <div ref={ref} className="print-document">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={getMarkdownComponents({
                editable,
                onSave: job.changeQuote,
                style,
              })}
            >
              {job.quote.content}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    );
  }

  return (
    editingSection === null &&
    toggleSection &&
    closeEditor &&
    saveSection &&
    sections && (
      <PreDefineStructureQuotePreview
        {...{
          editingSection,
          toggleSection,
          closeEditor,
          saveSection,
          sections,
        }}
      />
    )
  );
}

export function RecentTemplate({
  template,
  onChange,
}: {
  onChange: ({ id, name }: { id: string; name: TemplateMeta['name'] }) => void;
  template: typeof TEMPLATE;
}) {
  const changeHandler = (value: string) => {
    const selected: Template = Object.values(template).filter(
      (temp) => temp.id === value,
    )[0];
    onChange({ name: selected.meta.name, id: selected.id });
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#E8EAED] bg-white p-3">
      <h3 className="mb-3 text-[0.8125rem] font-semibold">Recent Templetes</h3>
      <RadioGroup
        onValueChange={changeHandler}
        defaultValue={'basic-template-001'}
        className="flex flex-wrap justify-between"
      >
        {Object.values(template)
          .splice(0, 3)
          .map(({ id, meta }) => (
            <div
              key={id}
              className="shadow rounded-sm overflow-hidden hover:bg-blue-300/50 w-10 h-10 flex items-center gap-3"
            >
              <RadioGroupItem value={id} id={id} className="hidden" />

              <Label htmlFor={id} className="text-[0.5rem] flex flex-col">
                <div className="w-full h-full">
                  <Image
                    width={500}
                    height={500}
                    src={meta.img}
                    alt={`${meta.name} Template`}
                    className="w-full h-full"
                  />
                </div>

                <span>{meta.name}</span>
              </Label>
            </div>
          ))}
        <Link
          href="/dashboard/template"
          className="shadow rounded-sm overflow-hidden hover:bg-blue-300/50 w-10 h-10 flex justify-center items-center gap-3"
        >
          <span className="text-overline">More</span>
        </Link>
      </RadioGroup>
    </div>
  );
}

export function ActionAndStatsSidebar({
  onCopy,
  onExport,
  onMarkSent,
  quote,
  className,
}: {
  onCopy: () => void;
  onExport: () => void;
  onMarkSent: () => void;
  quote?: QuoteRecord;
  className?: string;
}) {
  return (
    <aside className={cn('flex flex-col space-y-3', className)}>
      <QuoteActions {...{ onCopy, onExport, onMarkSent }} />
      <QuoteHealth />
      {quote && <JobDetails quote={quote} />}
    </aside>
  );
}

function QuoteDetails({
  quote,
  onBack,
  onCopy,
  onDuplicate,
  onExport,
  onMarkSent,
  onUpdateName,
  sections,
  onUpdateSections,
}: {
  quote: QuoteRecord;
  onBack: () => void;
  onCopy: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onMarkSent: () => void;
  onUpdateName: (name: string) => void;
  sections: QuoteSections;
  onUpdateSections: (patch: Partial<QuoteSections>) => void;
}) {
  const ref = useRef(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [name, setName] = useState(quote.title);
  const [activeDetailTab, setActiveDetailTab] = useState('Summary');
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<number | null>(null);
  const topMenuRef = useRef<HTMLDivElement>(null);
  const hasUnsavedChanges = name.trim() !== quote.title;
  const [quoteData, setQuote] = useState(quote);

  const toggleSection = (section: number) =>
    setEditingSection((current) => (current === section ? null : section));
  const closeEditor = () => setEditingSection(null);
  const saveSection = (patch: Partial<QuoteSections>, message: string) => {
    onUpdateSections(patch);
    setEditingSection(null);
    toast.success(message);
  };

  useEffect(() => {
    // quoteService.getQuote(quote.id).then(() => {});
  }, [quote.id]);

  useEffect(() => {
    const closeTopMenu = (event: MouseEvent) => {
      if (!topMenuRef.current?.contains(event.target as Node)) {
        setTopMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', closeTopMenu);
    return () => document.removeEventListener('mousedown', closeTopMenu);
  }, []);

  return (
    <section className="flex h-full min-h-0 w-full flex-1 flex-col bg-[#FCFCFD] overflow-hidden">
      <div className="relative flex h-12 sm:h-13 shrink-0 items-center justify-between border-b border-[#E8EAED] bg-[#FCFCFD] px-3 sm:px-5 z-20">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-overline font-semibold text-[#FF5A1F] hover:bg-[#FFF5F0] min-[1200px]:text-[#4E5661] min-[1200px]:font-medium min-[1200px]:hover:bg-transparent"
        >
          <ArrowLeft className="size-3.5" /> Back to quotes
        </button>
        <div ref={topMenuRef} className="flex gap-2">
          <button
            type="button"
            onClick={onDuplicate}
            className="flex h-8 items-center gap-1.5 sm:gap-2 rounded-md border border-[#DFE3E8] px-2.5 sm:px-3 text-overline font-semibold transition hover:bg-neutral-50"
          >
            <Layers className="size-3.5" />
            <span className="hidden sm:inline">Duplicate</span>
          </button>
          <button
            type="button"
            onClick={() => setTopMenuOpen((current) => !current)}
            aria-expanded={topMenuOpen}
            className="flex size-8 items-center justify-center rounded-md border border-[#DFE3E8] transition hover:bg-neutral-50"
          >
            <Ellipsis className="size-4" />
          </button>
          {topMenuOpen && (
            <div className="absolute right-3 sm:right-5 top-11 z-20 w-40 rounded-lg border border-[#DFE3E8] bg-white p-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  onCopy();
                  setTopMenuOpen(false);
                }}
                className="w-full rounded-md px-3 py-2 text-left text-overline hover:bg-[#F5F7F9]"
              >
                Copy quote
              </button>
              <button
                type="button"
                onClick={() => {
                  onExport();
                  setTopMenuOpen(false);
                }}
                className="w-full rounded-md px-3 py-2 text-left text-overline hover:bg-[#F5F7F9]"
              >
                Export quote
              </button>
              <button
                type="button"
                onClick={() => {
                  onMarkSent();
                  setTopMenuOpen(false);
                }}
                className="w-full rounded-md px-3 py-2 text-left text-overline hover:bg-[#F5F7F9]"
              >
                Mark as sent
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden">
        <div className="border-b border-[#E8EAED] bg-white px-3 sm:px-5 pt-3 sm:pt-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {isEditingName ? (
                  <input
                    autoFocus
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        setName(quote.title);
                        setIsEditingName(false);
                      }
                    }}
                    className="h-7 w-full max-w-xs rounded-md border border-[#C9D0D7] px-2 text-[0.9375rem] sm:text-[1rem] font-semibold text-[#20242A] outline-none focus:border-[#FF5A1F]"
                  />
                ) : (
                  <h2 className="truncate text-[0.9375rem] sm:text-[1rem] font-semibold text-[#20242A]">
                    {quote.title}
                  </h2>
                )}
                <button
                  type="button"
                  aria-label="Edit quote name"
                  onClick={() => setIsEditingName(true)}
                  className="shrink-0 text-[#9299A3] transition hover:text-[#4E5661]"
                >
                  <Pencil className="size-3.5" />
                </button>
              </div>
              <p className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-overline text-[#68717D]">
                <span>Job ID: {quote.jobId}</span>
                <span className="hidden sm:inline h-3 w-px bg-[#D9DDE2]" />
                <span>Created: Today, 10:24 AM</span>
                <span className="hidden sm:inline h-3 w-px bg-[#D9DDE2]" />
                <span>Valid for 30 days</span>
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateName(name.trim());
                    setIsEditingName(false);
                  }}
                  disabled={!name.trim()}
                  className="rounded-md bg-[#FF4F12] px-3 py-1.5 sm:py-2 text-overline font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save updates
                </button>
              )}
              <StatusSelector
                className="text-xs font-semibold"
                {...{
                  options: [
                    { label: 'DRAFT', value: 'DRAFT' },
                    { label: 'APPROVED', value: 'APPROVED' },
                    { label: 'SENT', value: 'SENT' },
                    { label: 'ACCEPTED', value: 'ACCEPTED' },
                    { label: 'READY', value: 'READY' },
                    { label: 'VIEWED', value: 'VIEWED' },
                    { label: 'EXPIRED', value: 'EXPIRED' },
                    { label: 'REJECTED', value: 'REJECTED' },
                  ],
                  quote: { status: quoteData.status },
                  onChange: (value: string) => {
                    setQuote((prev) => ({
                      ...prev,
                      status: value as QuoteStatus,
                    }));
                  },
                }}
              />
            </div>
          </div>
          <div className="mt-3 sm:mt-5 flex gap-5 sm:gap-8 overflow-x-auto scrollbar-none text-overline font-medium text-[#5F6772]">
            {['Summary', 'Versions (2)', 'Activity', 'Details'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveDetailTab(tab)}
                className={cn(
                  'shrink-0 border-b-2 px-1 pb-2 sm:pb-3',
                  activeDetailTab === tab
                    ? 'border-[#FF5A1F] font-semibold text-[#FF5A1F]'
                    : 'border-transparent',
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {activeDetailTab === 'Summary' ? (
          <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_10.5rem] xl:grid-cols-[minmax(0,1fr)_11.5rem] gap-3 p-2.5 sm:p-3">
            <QuotePreview
              ref={ref}
              {...{
                editingSection,
                toggleSection,
                closeEditor,
                saveSection,
                sections,
              }}
            />

            <ActionAndStatsSidebar
              {...{ onCopy, onExport, onMarkSent, quote }}
            />
          </div>
        ) : (
          <div className="flex min-h-60 items-center justify-center p-6">
            <div className="max-w-sm text-center">
              <h3 className="text-sm font-semibold text-[#20242A]">
                {activeDetailTab}
              </h3>
              <p className="mt-2 text-xs leading-5 text-[#68717D]">
                {activeDetailTab === 'Versions (2)' &&
                  'Version 2 is current. Version history loads from saved quote records later.'}
                {activeDetailTab === 'Activity' &&
                  'No recent activity for this mock quote.'}
                {activeDetailTab === 'Details' &&
                  'Quote metadata, customer details, job details show here when backend connects.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<QuoteRecord[]>(QUOTES);
  const [selectedId, setSelectedId] = useState(QUOTES[0].id);
  const [activeTab, setActiveTab] = useState('All Quotes');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All Status');
  const [quoteType, setQuoteType] = useState('All Types');
  const [sortOrder, setSortOrder] = useState('Date: Newest');
  const [showFilters, setShowFilters] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const isLargeScreenRef = useRef(false);
  const { setPageInfo } = usePage();

  useEffect(() => {
    const newData = {
      ...{
        ...HEADER,
      },
    };
    setPageInfo(newData);
    return () =>
      setPageInfo({
        ...HEADER,
      });
  }, [setPageInfo]);

  useEffect(() => {
    const checkScreen = () => {
      const isLarge = window.innerWidth >= 1200;
      if (isLarge && !isLargeScreenRef.current) {
        setDetailOpen(true);
      }
      isLargeScreenRef.current = isLarge;
    };

    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);
  // Per-quote editable sections (UI only until the backend is connected)
  const [sectionsById, setSectionsById] = useState<
    Record<string, QuoteSections>
  >({});
  const pageSize = 5;

  const filteredQuotes = useMemo(() => {
    return quotes.filter((quote) => {
      const matchesTab =
        activeTab === 'All Quotes' ||
        (activeTab !== 'Archived' && quote.status === activeTab);
      const matchesStatus = status === 'All Status' || quote.status === status;
      const matchesType =
        quoteType === 'All Types' || quote.type.includes(quoteType);
      const normalizedQuery = query.trim().toLowerCase();
      const matchesQuery =
        !normalizedQuery ||
        quote.title.toLowerCase().includes(normalizedQuery) ||
        quote.customer.toLowerCase().includes(normalizedQuery) ||
        quote.jobId.toLowerCase().includes(normalizedQuery);

      return matchesTab && matchesStatus && matchesType && matchesQuery;
    });
  }, [activeTab, query, quoteType, quotes, status]);

  const visibleQuotes = useMemo(() => {
    return [...filteredQuotes].sort((first, second) => {
      if (sortOrder === 'Date: Oldest')
        return first.jobId.localeCompare(second.jobId);
      return second.jobId.localeCompare(first.jobId);
    });
  }, [filteredQuotes, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(visibleQuotes.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedQuotes = visibleQuotes.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const selectedQuote =
    quotes.find((quote) => quote.id === selectedId) ?? quotes[0] ?? QUOTES[0];

  const selectedSections = sectionsById[selectedQuote.id] ?? DEFAULT_SECTIONS;

  const updateSelectedSections = (patch: Partial<QuoteSections>) => {
    setSectionsById((current) => ({
      ...current,
      [selectedQuote.id]: {
        ...(current[selectedQuote.id] ?? DEFAULT_SECTIONS),
        ...patch,
      },
    }));
  };

  const markQuoteAsSent = (id: string) => {
    const quote = quotes.find((item) => item.id === id);
    if (!quote || quote.status === 'SENT') {
      toast.info('This quote is already marked as sent.');
      return;
    }

    setQuotes((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status: 'SENT' } : item,
      ),
    );
    toast.success('Quote marked as sent.');
  };

  const duplicateQuote = (quote: QuoteRecord) => {
    const copy: QuoteRecord = {
      ...quote,
      id: generateQuoteCopyId(quote.id),
      jobId: `${quote.jobId}-COPY`,
      title: `Copy of ${quote.title}`,
      status: 'DRAFT',
      date: 'Today',
      time: 'Now',
    };

    setQuotes((current) => [copy, ...current]);
    setSectionsById((current) => ({
      ...current,
      [copy.id]: current[quote.id] ?? DEFAULT_SECTIONS,
    }));
    setSelectedId(copy.id);
    setActiveTab('All Quotes');
    setPage(1);
    toast.success('Quote duplicated as a draft.');
  };

  const duplicateSelectedQuote = () => {
    if (selectedQuote) duplicateQuote(selectedQuote);
  };

  const updateSelectedQuoteName = (name: string) => {
    if (!selectedQuote || !name) return;

    setQuotes((current) =>
      current.map((quote) =>
        quote.id === selectedQuote.id ? { ...quote, title: name } : quote,
      ),
    );
    toast.success('Quote updates saved.');
  };

  const clearFilters = () => {
    setQuery('');
    setStatus('All Status');
    setQuoteType('All Types');
    setSortOrder('Date: Newest');
    setActiveTab('All Quotes');
    setPage(1);
  };

  return (
    <div
      className={cn(
        'h-full min-h-0 w-full overflow-hidden bg-white',
        detailOpen
          ? 'min-[1200px]:grid min-[1200px]:grid-cols-[minmax(30rem,1.08fr)_minmax(28rem,0.92fr)]'
          : 'flex flex-col',
      )}
    >
      <section
        className={cn(
          'flex h-full min-h-0 flex-1 flex-col border-r border-[#E3E6EA] bg-white',
          detailOpen
            ? 'hidden min-[1200px]:flex min-[1200px]:w-auto'
            : 'flex w-full',
        )}
      >
        <div className="shrink-0 border-b border-[#E8EAED] px-3 sm:px-6 pt-2 sm:pt-3">
          <div className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none min-[1450px]:gap-7">
            {QUOTE_TABS.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setActiveTab(tab.label);
                  setPage(1);
                }}
                className={cn(
                  'flex h-11 sm:h-12 shrink-0 items-center gap-1.5 sm:gap-2 border-b-2 px-1 text-overline font-semibold',
                  activeTab === tab.label
                    ? 'border-[#FF5A1F] text-[#FF5A1F]'
                    : 'border-transparent text-[#4E5661]',
                )}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="rounded-full bg-[#F2F3F5] px-1.5 py-0.5 text-[0.625rem] text-[#5F6772]">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 px-3 sm:px-6 py-2.5 sm:py-4">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-[#DFE3E8] px-3">
              <Search className="size-4 shrink-0 text-[#818995]" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search quotes..."
                className="min-w-0 flex-1 bg-transparent text-overline outline-none placeholder:text-[#9299A3]"
              />
            </label>
            <button
              type="button"
              onClick={() => setShowFilters((current) => !current)}
              aria-expanded={showFilters}
              className={cn(
                'flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#DFE3E8] px-3 text-overline font-semibold transition-colors',
                showFilters
                  ? 'bg-[#FFF1EA] border-[#FF8B5B] text-[#FF5A1F]'
                  : 'bg-white text-[#4E5661]',
              )}
            >
              <Filter className="size-3.5" />
              <span>Filters</span>
            </button>
          </div>

          <div
            className={cn(
              'grid grid-cols-3 gap-2 sm:flex sm:items-center',
              showFilters ? 'grid' : 'hidden sm:flex',
            )}
          >
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-9 min-w-0 rounded-md border border-[#DFE3E8] bg-white px-2 text-overline font-medium outline-none"
            >
              <option>All Status</option>
              <option>Draft</option>
              <option>Sent</option>
              <option>Accepted</option>
              <option>Open</option>
            </select>
            <select
              value={quoteType}
              onChange={(event) => {
                setQuoteType(event.target.value);
                setPage(1);
              }}
              className="h-9 min-w-0 rounded-md border border-[#DFE3E8] bg-white px-2 text-overline font-medium outline-none"
            >
              <option>All Types</option>
              <option>Bathroom</option>
              <option>Kitchen</option>
              <option>Repair</option>
            </select>
            <select
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value);
                setPage(1);
              }}
              className="h-9 min-w-0 rounded-md border border-[#DFE3E8] bg-white px-2 text-overline font-medium outline-none"
            >
              <option>Date: Newest</option>
              <option>Date: Oldest</option>
            </select>
          </div>

          {showFilters && (
            <div className="flex w-full items-center justify-between rounded-md bg-[#F7F8FA] px-3 py-2 text-overline text-[#5F6772]">
              <span>Use search, status, type, and date to refine quotes.</span>
              <button
                type="button"
                onClick={clearFilters}
                className="font-semibold text-[#FF5A1F]"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 sm:px-6">
          {paginatedQuotes.length ? (
            paginatedQuotes.map((quote) => (
              <QuoteRow
                key={quote.id}
                quote={quote}
                selected={selectedId === quote.id}
                menuOpen={menuOpenId === quote.id}
                onSelect={() => {
                  setSelectedId(quote.id);
                  setDetailOpen(true);
                }}
                onDuplicate={() => duplicateQuote(quote)}
                onMarkSent={() => markQuoteAsSent(quote.id)}
                onToggleMenu={() =>
                  setMenuOpenId((current) =>
                    current === quote.id ? null : quote.id,
                  )
                }
              />
            ))
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#7B838E]">
              No quotes match these filters.
            </div>
          )}
        </div>

        <footer className="flex shrink-0 flex-col sm:flex-row items-center justify-between gap-2 border-t border-[#E8EAED] px-3 sm:px-6 py-2.5 sm:py-0 h-auto sm:h-12 text-overline text-[#68717D]">
          <span className="text-center sm:text-left">
            Showing{' '}
            {visibleQuotes.length ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, visibleQuotes.length)} of{' '}
            {visibleQuotes.length} quotes
          </span>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="p-1 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="size-4" />
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={cn(
                    'flex size-7 items-center justify-center rounded-md',
                    currentPage === pageNumber &&
                      'border border-[#FF8B5B] bg-[#FFF7F3] font-semibold text-[#FF5A1F]',
                  )}
                >
                  {pageNumber}
                </button>
              ),
            )}
            <button
              type="button"
              aria-label="Next page"
              disabled={currentPage === totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="p-1 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </footer>
      </section>

      <div
        className={cn(
          'h-full min-h-0 flex-1 w-full flex-col bg-[#FCFCFD] overflow-hidden',
          detailOpen ? 'flex min-[1200px]:flex' : 'hidden',
        )}
      >
        <QuoteDetails
          key={selectedQuote.id}
          quote={selectedQuote}
          onBack={() => setDetailOpen(false)}
          onCopy={() => copySelectedQuote({ selectedQuote })}
          onDuplicate={duplicateSelectedQuote}
          onExport={exportSelectedQuote}
          onMarkSent={() =>
            markSelectedQuoteAsSent({ selectedQuote, setQuotes })
          }
          onUpdateName={updateSelectedQuoteName}
          sections={selectedSections}
          onUpdateSections={updateSelectedSections}
        />
      </div>
    </div>
  );
}
