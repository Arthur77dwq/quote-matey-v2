import { Api } from '@/lib/api/api';

async function getQuote(quoteId: string): Promise<Response> {
  return Api(`/api/quote?quoteId=${encodeURIComponent(quoteId)}`, {
    method: 'GET',
  });
}

async function reGenerateQuote({
  quoteId,
}: {
  quoteId: string;
}): Promise<Response> {
  return Api(`/api/quote/regenerate`, {
    method: 'POST',
    body: JSON.stringify({ quoteId }),
  });
}

export const quoteService = {
  reGenerateQuote,
  getQuote,
};
