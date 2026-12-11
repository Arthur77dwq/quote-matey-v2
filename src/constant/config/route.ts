export const AUTH_ROUTES = ['/login', '/signup', '/reset-password'] as const;

export const PROTECTED_ROUTES = [
  '/dashboard',
  '/pricing/success',
  '/pricing/cancel',
] as const;

export const ADMIN_ROUTE = ['/dashboard/analytics'] as const;
