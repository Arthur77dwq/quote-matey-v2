import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import {
  ADMIN_ROUTE,
  AUTH_ROUTES,
  PROTECTED_ROUTES,
} from './constant/config/route';
import { getUserId } from './lib/auth/user';
import { matchRoute } from './lib/utils';

function PricingRouteHandler({ request }: { request: NextRequest }) {
  const nextUrl = request.nextUrl;
  const paramRequirement = !(
    nextUrl.searchParams.get('subscription_id') &&
    nextUrl.searchParams.get('ba_token') &&
    nextUrl.searchParams.get('token')
  );

  if (nextUrl.pathname.includes('/pricing/success'))
    if (paramRequirement)
      return NextResponse.redirect(new URL('/pricing', request.url));

  if (nextUrl.pathname.includes('/pricing/cancel'))
    if (
      !(
        nextUrl.searchParams.get('plan') &&
        nextUrl.searchParams.get('next_billing_date')
      )
    )
      return NextResponse.redirect(new URL('/pricing', request.url));
}

function AuthRouteHandler({ request }: { request: NextRequest }) {
  const pathname = request.nextUrl.pathname;
  const isAuthPage = matchRoute(pathname, AUTH_ROUTES);

  // Logged in → block auth pages
  if (isAuthPage) {
    return NextResponse.redirect(new URL('/', request.url));
  } // Logged in → redirect home to dashboard
  if (pathname === '/' || pathname === '/dashboard') {
    return NextResponse.redirect(new URL('/dashboard/chat', request.url));
  }
}

function unAuthRouteHandler({ request }: { request: NextRequest }) {
  const pathname = request.nextUrl.pathname;
  const isProtectedPage = matchRoute(pathname, PROTECTED_ROUTES);
  const url = new URL('/', request.url);

  if (request.url.includes('/dashboard')) {
    url.searchParams.set('reason', 'unauthorized');
    url.searchParams.set('target', pathname);
    return NextResponse.redirect(url);
  }

  // Not logged in → block protected pages
  if (isProtectedPage) {
    const url = new URL('/login', request.url);
    url.searchParams.set('reason', 'unauthorized');
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }
}

export function AdminRouteHandler({
  request,
  admin,
}: {
  request: NextRequest;
  admin: boolean;
}) {
  const isAdminRoute = matchRoute(request.nextUrl.pathname, ADMIN_ROUTE);

  if (!isAdminRoute) {
    return null;
  }

  // Non-admin users are redirected to the dashboard.
  if (!admin) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Admin users can access the requested page.
  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { uid, admin } = token
    ? await getUserId(token).catch(() => ({
        uid: null,
        admin: false,
      }))
    : {
        uid: null,
        admin: false,
      };

  const pricingResponse = PricingRouteHandler({ request });

  if (pricingResponse) {
    return pricingResponse;
  }

  if (!uid) {
    return unAuthRouteHandler({ request }) ?? NextResponse.next();
  }

  const adminResponse = AdminRouteHandler({
    request,
    admin: admin === true,
  });

  if (adminResponse) {
    return adminResponse;
  }

  return AuthRouteHandler({ request }) ?? NextResponse.next();
}

export const config = {
  matcher: ['/', '/pricing/:path*', '/login', '/signup', '/dashboard/:path*'],
};
