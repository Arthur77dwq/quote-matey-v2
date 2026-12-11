import { Message } from '@/types/chat';

import { prepareMessage } from './message';

export function createTextMsg(msg: string) {
  const preparedMessage: Message = prepareMessage({
    text: msg,
  });

  return preparedMessage;
}

export const findTextpart = (parts: Message['parts']) => {
  return parts.find((part) => 'text' in part) || { text: '' };
};

export async function readStreamResponse(res: Response) {
  const reader = res.body?.getReader();

  if (!reader) {
    throw new Error('No response body');
  }

  let result = '';

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    result += new TextDecoder().decode(value);
  }

  const lines = result
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line) => JSON.parse(line));
}

export async function* mockStream(msg?: string) {
  yield { text: msg };
}

/* eslint-disable require-yield */
export async function* failingStream(status: number) {
  throw { status };
}
