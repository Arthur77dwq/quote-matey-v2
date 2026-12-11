import { Api } from './api';
import { withApiErrorHandler } from './handler';

type ApiJsonOptions = RequestInit & {
  token?: string;
};

async function requestJson<T>(
  input: RequestInfo | URL,
  init?: ApiJsonOptions,
): Promise<T> {
  const { token, headers, ...rest } = init || {};

  const res = await Api(input, {
    ...rest,
    headers: {
      ...Object.fromEntries(new Headers(headers).entries()),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  if (res.redirected) {
    window.location.href = new URL(
      res.url,
      process.env.NEXT_PUBLIC_APP_URL,
    ).pathname;
  }

  return res.json() as Promise<T>;
}

export const apiJson = withApiErrorHandler(requestJson);
