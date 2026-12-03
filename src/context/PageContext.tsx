import {
  createContext,
  ReactNode,
  RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useReactToPrint } from 'react-to-print';

import { HeaderType, PageContextType, PrintOptions } from '@/types/dashboard';

const PageContext = createContext<PageContextType | null>(null);

export function PageProvider({ children }: { children: ReactNode }) {
  const [contextData, setContextData] = useState<HeaderType | null>(null);
  const [ref, setRef] = useState<RefObject<HTMLDivElement | null>>();
  const printOptions = useRef<PrintOptions | null>(null);

  const handlePrint = useReactToPrint({
    contentRef: {
      get current() {
        return printOptions.current?.ref.current ?? null;
      },
    },
    documentTitle: () => printOptions.current?.title ?? 'Document',
  });

  const onExport = useCallback(
    (options: PrintOptions) => {
      printOptions.current = options;
      handlePrint();
    },
    [handlePrint],
  );

  const value: PageContextType = useMemo(
    () => ({
      action: {
        onCopy: () => {},
        onMarkSent: () => {},
        onExport,
      },
      printAble: {
        ref: ref,
      },
      setPrintAble: setRef,
      pageInfo: contextData,
      setPageInfo: setContextData,
    }),
    [contextData, ref, onExport],
  );

  return <PageContext value={value}>{children}</PageContext>;
}

export function usePage() {
  const context = useContext(PageContext);
  if (!context) {
    throw new Error('usePage must be used within an PageProvider');
  }
  return context;
}

export default PageContext;
