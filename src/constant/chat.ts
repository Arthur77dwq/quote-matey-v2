import * as Icons from 'lucide-react';

import { QuoteActivityType } from '@/types/dashboard';
import { IconKeys } from '@/types/global';

export const STOPWORDS = [
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'is',
  'are',
  'was',
  'were',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'by',
  'from',
  'this',
  'that',
  'it',
  'as',
  'during',
  'into',
  'has',
  'have',
  'had',
];

export const activityConfig: Record<
  QuoteActivityType,
  { icon: keyof typeof Icons | IconKeys; color: string }
> = {
  CREATED: {
    icon: 'FilePlus',
    color: 'text-blue-600 bg-blue-100',
  },
  UPDATED: {
    icon: 'Pencil',
    color: 'text-amber-600 bg-amber-100',
  },
  SENT: {
    icon: 'Send',
    color: 'text-indigo-600 bg-indigo-100',
  },
  VIEWED: {
    icon: 'Eye',
    color: 'text-gray-600 bg-gray-100',
  },
  APPROVED: {
    icon: 'CheckCircle2',
    color: 'text-green-600 bg-green-100',
  },
  REJECTED: {
    icon: 'XCircle',
    color: 'text-red-600 bg-red-100',
  },
  COMMENTED: {
    icon: 'MessageSquare',
    color: 'text-purple-600 bg-purple-100',
  },
};
