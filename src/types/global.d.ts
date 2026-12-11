import * as Icons from 'lucide-react';
import { CSSProperties } from 'react';
import { z } from 'zod';

import {
  loginSchema,
  resetSchema,
  signUpSchema,
} from '@/lib/schemas/auth.schema';

import { AUTHForm } from './pages';

export type UserRole = 'admin' | 'moderator' | 'user';

export type User = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  token: string;
  role: UserRole;
  admin: boolean;
  subscription: Subscription[] | null;
};

export type AuthContextType = {
  user: User | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  withPopUp: () => Promise<UserCredential | undefined>;
  signIn: (
    email: string,
    password: string,
  ) => Promise<UserCredential | undefined>;
  signUp: (
    name: string,
    email: string,
    password: string,
  ) => Promise<UserCredential | undefined>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<UserCredential | undefined>;
};

export type ErrorConfig = {
  message: string;
  type?: 'error' | 'warning' | 'info';
  hide?: boolean;
  action?: string;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export type PreviewFile = File & {
  preview: string;
  base64: string;
};

export type MetadataProps = {
  title?: string;
  description?: string;
  image?: string;
  path?: string;
  noIndex?: boolean;
};
export type LogoType = {
  normal: string;
  big?: string | null;
  with_bg?: string | null;
  social?: string | null;
  long_with_subtitle?: string | null;
  long_with_out_subtitle?: string | null;
};

export type BrandType = {
  active: boolean;
  logo: LogoType;
};

export type ImageType = {
  type: 'IMG';
  alt: string;
  src: string;
  aspect?: string;
};

export type GlobalMetaDataType = {
  siteName: string;
  siteUrl: string;
  category: string;
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  defaultKeywords: string[];
  defaultOgImage: string;
  author: string;
  robots: {
    index: boolean;
    follow: boolean;
  };
};

export type HeaderType = 'LANDING_HEADER' | 'DASHBOARD_HEADER';
export type FooterType = 'GLOBAL_FOOTER';

export type IconKeys =
  | 'google'
  | 'image'
  | 'text'
  | 'trend'
  | 'graph'
  | 'boost'
  | 'performance'
  | 'toolBox'
  | 'tools'
  | 'LongTailArrow';

export type IconType = {
  type: 'ICON';
  active: boolean;
  strokeWidth?: number;
  position: 'left' | 'center' | 'right';
  icon: keyof typeof Icons | IconKeys;
  color?: string;
};

export type Theme = 'dark' | 'light';

export type buttonVarient =
  | 'default'
  | 'secondary'
  | 'secondary-dark'
  | 'outline';

export type Highlight = {
  active: boolean;
  type: 'dot' | 'badge';
  defaultValue: string;
  style?: CSSProperties;
};

export type LINK = {
  href: string;
  target: '_self' | '_blank' | '_parent' | '_top' | string;
  text: string | null;
  icon?: IconType;
  highlight?: Highlight;
  active: boolean;
  access?: UserRole[];
};

export type HiddenAttr = {
  mobile?: boolean;
  tablet?: boolean;
  desktop?: boolean;
  auth?: boolean;
};

export type Button = {
  id: number;
  variant: buttonVariants;
  link: LINK | null;
  text: string;
  hidden?: HiddenAttr;
  icon: IconType | null;
};

export type NavBar = {
  active: boolean;
  links?: LINK[];
};

export type headers = {
  logo: ImageType & Link;
  type: HeaderType;
  navBar: NavBar;
  buttons?: Button[];
};

export type FOOTERLINKS = {
  category: string;
  links: LINK[];
};

export type footer = {
  BgImage: ImageType;
  type: FooterType;
  title: string;
  cta: LINK;
  linkCategory: FOOTERLINKS[];
};

export type loginFormData = z.infer<typeof loginSchema>;
export type signUpFormData = z.infer<typeof signUpSchema>;
export type resetFormData = z.infer<typeof resetSchema>;

export type NotFound = {
  tag?: string;
  title: HeadingNode;
  subTitle: string;
  description: string;
  buttons: Button[];
};

export type GlobalData = {
  brand: BrandType;
  metadata?: GlobalMetaDataType | null;

  authDialog: AUTHForm;
  authDialogLogin: AUTHForm;
  headers?: headers | null;
  footer?: footer | null;
  notFound: NotFound;
};
