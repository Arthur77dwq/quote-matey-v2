import { ApiError } from './error';

export async function Api(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const res = await fetch(input, {
    ...init,
    credentials: 'include',
    method: init?.method || 'GET',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...Object.fromEntries(new Headers(init?.headers).entries()),
    },
  });

  if (!res.ok) {
    const contentType = res.headers.get('content-type');

    let data: unknown;

    try {
      data = contentType?.includes('application/json')
        ? await res.json()
        : await res.text();
    } catch {
      data = null;
    }

    const message =
      typeof data === 'object' && data !== null && 'message' in data
        ? String(data.message)
        : typeof data === 'string' && data
          ? data
          : `API request failed (${res.status})`;

    throw new ApiError(message, res.status, data);
  }

  return res;
}
