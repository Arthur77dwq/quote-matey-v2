import { NextRequest } from 'next/server';

import { getTestAuthToken } from '@/lib/test/auth';

interface CreateRequestOptions {
  body?: Record<string, unknown>;
  method?: string;
  headers?: HeadersInit;
}

interface CreateRequestOptions {
  url: string;
  body?: Record<string, unknown>;
  method?: string;
  headers?: HeadersInit;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export async function createRequest({
  url,
  body = {},
  method = 'POST',
  headers,
}: CreateRequestOptions) {
  const uid = process.env.TEST_USER_UID;

  if (!uid) {
    throw new Error('TEST_USER_UID is not configured');
  }

  const token = await getTestAuthToken(uid);

  const requestHeaders = new Headers(headers);

  requestHeaders.set('Authorization', `Bearer ${token}`);

  if (body && method !== 'GET' && method !== 'HEAD') {
    requestHeaders.set('Content-Type', 'application/json');
  }

  const requestUrl = new URL(`/api/${url}`, API_BASE_URL);

  return new NextRequest(requestUrl, {
    method,
    headers: requestHeaders,
    body:
      method === 'GET' || method === 'HEAD' ? undefined : JSON.stringify(body),
  });
}

export async function createApiRequest({
  url,
  body,
}: {
  url: string;
  body: Record<string, unknown>;
}) {
  const uid = process.env.TEST_USER_UID;

  if (!uid) {
    throw new Error('TEST_USER_UID is not configured');
  }

  const token = await getTestAuthToken(uid);

  return fetch(`${API_BASE_URL}/api/${url}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}
