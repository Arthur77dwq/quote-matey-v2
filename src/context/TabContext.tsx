import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import { TabContextType } from '@/types/dashboard';

const TabContext = createContext<TabContextType | null>(null);

export function TabProvider({
  children,
  initial,
}: {
  children: ReactNode;
  initial?: { current: string };
}) {
  const [contextData, setContextData] = useState<{ current: string }>(
    initial || ({} as { current: string }),
  );
  const value: TabContextType = useMemo(
    () => ({
      tab: contextData,
      setTab: setContextData,
    }),
    [contextData],
  );

  return <TabContext value={value}>{children}</TabContext>;
}

export function useTab() {
  const context = useContext(TabContext);
  if (!context) {
    throw new Error('useTab must be used within an TabProvider');
  }
  return context;
}

export default TabContext;
