import { TEMPLATE } from '@/constant/quote/templates';

type MarkdownElement =
  | 'h1'
  | 'h2'
  | 'p'
  | 'hr'
  | 'table'
  | 'thead'
  | 'tbody'
  | 'tr'
  | 'th'
  | 'td'
  | 'strong'
  | 'ul'
  | 'li';

export type MarkdownTemplate = Record<MarkdownElement, string>;
export type TemplateName = keyof typeof TEMPLATE;
export type TemplateMeta = {
  name: TemplateName;
  img: string;
};

export type Template = {
  id: string;
  meta: TemplateMeta;
  style: MarkdownTemplate;
};
