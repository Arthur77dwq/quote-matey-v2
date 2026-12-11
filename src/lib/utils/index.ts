import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { RichText } from '@/types/pages';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function matchRoute(pathname: string, routes: readonly string[]) {
  return routes.some((route) => pathname.startsWith(route));
}

export function toDate(value?: string) {
  if (!value) return undefined;

  const date = new Date(value);

  return isNaN(date.getTime()) ? undefined : date;
}

export function formattedDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function cleanOutput(text?: string): string | undefined {
  return text
    ?.replace(/\*\*/g, '')
    ?.replace(/#{2,}/g, '')
    ?.replace(/[🎯✅🔥]/gu, '');
  // ?.replace(/\s+/g, ' ');
}

export const isProd = process.env.PAYPAL_ENV === 'live';

export const nameAcronoym = (name: string) => {
  const parts = name?.trim().split(/\s+/) ?? [];
  const acronymArray = parts.map((part) => part[0]);
  const acronym = acronymArray.join('');
  return acronym || null;
};

export const styleParse = (node: RichText) => {
  const weightClass = {
    thin: 'font-thin',
    extralight: 'font-extralight',
    light: 'font-light',
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
    extrabold: 'font-extrabold',
    black: 'font-black',
  } as const;

  if (node.type === 'TEXT') {
    return cn(
      node?.bold && weightClass[node.weight ?? 'normal'],
      node?.italic && 'italic',
      node?.strike && 'line-through',
      node?.underline && 'underline',
      node?.color?.token && node.color.token,
      node?.color?.value && `text-[${node.color.value}]`,
    );
  }
};

export const prepareSlug = (text: string) => {
  const slug = text.toLowerCase().replace(/\./g, '').replace(/\s+/g, '-');
  return slug;
};

export const shortNumber = (x: number) =>
  Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(x);

export function getTimeDifference(date: string): string {
  const diff = Date.now() - new Date(date).getTime();

  if (diff < 0) return 'Just now';

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days} days ago`;
  if (hours > 0) return `${hours} hours ago`;
  if (minutes > 0) return `${minutes} minutes ago`;

  return 'Just now';
}

export const formatCreatedAt = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();

  const isToday = date.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isYesterday = date.toDateString() === yesterday.toDateString();

  const dateLabel = isToday
    ? 'today'
    : isYesterday
      ? 'yesterday'
      : date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });

  const timeLabel = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  return `Created on ${dateLabel} at ${timeLabel}`;
};
