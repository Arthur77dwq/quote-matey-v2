import { toast } from 'sonner';

import { QuoteRecord } from '@/app/dashboard/quotes/data';

export const copySelectedQuote = async ({
  selectedQuote,
}: {
  selectedQuote: QuoteRecord;
}) => {
  if (!selectedQuote) return;

  const summary = `${selectedQuote.title} (${selectedQuote.jobId}) — ${selectedQuote.price}`;
  try {
    await navigator.clipboard.writeText(summary);
    toast.success('Quote summary copied.');
  } catch {
    toast.info('Copy is only available in a secure browser context.');
  }
};

export const exportSelectedQuote = () => {
  toast.info(
    'PDF export will be connected when quotes are stored in the backend.',
  );
};

export const markSelectedQuoteAsSent = ({
  selectedQuote,
  setQuotes,
}: {
  selectedQuote: QuoteRecord;
  setQuotes: React.Dispatch<React.SetStateAction<QuoteRecord[]>>;
}) => {
  if (!selectedQuote || selectedQuote.status === 'SENT') {
    toast.info('This quote is already marked as sent.');
    return;
  }

  setQuotes((current) =>
    current.map((quote) =>
      quote.id === selectedQuote.id ? { ...quote, status: 'SENT' } : quote,
    ),
  );
  toast.success('Quote marked as sent.');
};
