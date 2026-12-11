import { JobStatus, QuoteStatus } from '@prisma/client';
import { CSSProperties } from 'react';

import { IconType, ImageType, LINK, NavBar } from '../global';
import { RichText } from '../pages';
import { TemplateMeta } from './template';

export type ActionCallSignature =
  keyof typeof import('@/app/dashboard/actions').ACTIONS;

export type DynamicValue =
  | {
      active: true;
      beforeValue?: RichText;
      afterValue?: RichText;
      defaultValue: RichText;
    }
  | { active: false };

export type CTA = {
  active: boolean;
  title: DynamicValue;
  description: DynamicValue;
  action: ActionCallSignature;
  style: 'primary' | 'secondary' | 'tertiary'; // TODO: Add styles according to design system
};

export type StatSummary = {
  active: boolean;
  title: DynamicValue;
  consumption: {
    icon?: IconType;
    total: number;
    used: number;
    stats: { name: string; active: boolean; used: number; total: number }[];
  };
  primaryCTA: CTA;
  style?: CSSProperties;
};

export type SideBarType = {
  active: boolean;
  logo?: ImageType & LINK;
  navBar?: NavBar;
  primaryCta?: CTA;
  statSummary?: StatSummary;
  bottom?: {
    active: boolean;
    title: string;
    description: string;
    link: LINK;
    icon: IconType;
  };
};

export type HeaderType = {
  content: {
    active: boolean;
    icon?: IconType;
    title: { active: boolean; content: string };
    description: {
      active: boolean;
      content: string;
    };
  };
};

export type JOBMEDIA = {
  id: string;
  url: string;
  name: string;
  type: string;
};

export type JOBIMAGE = JOBMEDIA & {
  type: `image/${string}`;
};

export type JOBVIDEO = JOBMEDIA & {
  type: `video/${string}`;
  thumbnailUrl?: string;
};

export type JOBAUDIO = JOBMEDIA & {
  type: `audio/${string}`;
};

export type QuoteType = {
  quoteId: string | null;
  version: string | null;
  status: QuoteStatus;
  content: string;
  template: { id: string; name: TemplateMeta['name'] };
};

export type JOBDETAILS = {
  jobId: string | null;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  analysisNote: string;
  technicalDetails: { title: string; details: string }[];
  scope: string;
  status?: JobStatus;

  media: {
    images: JOBIMAGE[];
    videos: JOBVIDEO[];
    audio: JOBAUDIO[];
  };
  quote: QuoteType;
};

export type DashboardData = {
  sidebar?: SideBarType;
};

export type Items = {
  id: string;
  type: 'quote' | 'job' | 'quote_template';
  lineItemCount?: number;
  title: string;
  customer?: {
    name: string;
  };
  amount?: {
    value: number;
    currency: string;
  };
  status?: 'Sent' | 'Draft' | 'scheduled' | 'completed';
  scheduledAt?: string;
  completedAt?: string;
  highlightTerms: string[];
  url: Link;
  location?: {
    address: string;
  };
  actions: [
    {
      id: string;
      label: string;
    },
  ];
};

export type ItemGroup = {
  type: 'quotes' | 'jobs' | 'templates';
  label: string;
  count: number;
  items: Items[];
};

export type SearchData = {
  query: string;
  totalResults: number;
  organization: {
    name: string;
  };
  groups: ItemGroup[];
  navigation: {
    keyboard: {
      next: 'ArrowDown';
      previous: 'ArrowUp';
      open: 'Enter';
      close: 'Escape';
    };
  };
};

export type PrintOptions = {
  ref: RefObject<HTMLElement | null>;
  title: string;
};

export type PageContextType = {
  action: {
    onExport: ({ ref, title }: PrintOptions) => void;
    onCopy: () => void;
    onMarkSent: () => void;
  };
  printAble: {
    ref: RefObject<HTMLDivElement | null>;
  };
  setPrintAble: SetStateAction;
  pageInfo: HeaderType | null;
  setPageInfo: Dispatch<SetStateAction<HeaderType | null>>;
};

export type JobContextType = {
  job: JOBDETAILS;
  actions: {
    job: {
      changeJobTitle: ({
        prev,
        value,
      }: {
        prev: string;
        value: string;
      }) => void;
      changeJobStatus: (status: JobStatus) => void;
    };
    quote: {
      changeQuote: ({ prev, value }: { prev: string; value: string }) => void;
      changeQuoteStatus: (status: QuoteStatus) => void;
      changeQuoteTemplate: ({
        id,
        name,
      }: {
        id: string;
        name: TemplateMeta['name'];
      }) => void;
    };
  };
};

export type TabContextType = {
  tab: { current: string };
  setTab: Dispatch<SetStateAction<JOBDETAILS | null>>;
};

export type QuoteActivityType =
  | 'CREATED'
  | 'UPDATED'
  | 'SENT'
  | 'VIEWED'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMMENTED';

export interface QuoteActivityItem {
  id: string;
  type: QuoteActivityType;
  title: string;
  description?: string;
  actor: string;
  createdAt: Date | string;
}
