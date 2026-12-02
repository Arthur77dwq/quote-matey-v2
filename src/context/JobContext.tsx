import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import { JobContextType, JOBDETAILS } from '@/types/dashboard';

const JobContext = createContext<JobContextType | null>(null);

export function JobProvider({
  children,
  initialJob,
}: {
  children: ReactNode;
  initialJob?: JOBDETAILS;
}) {
  const [contextData, setContextData] = useState<JOBDETAILS>(
    initialJob || ({} as JOBDETAILS),
  );

  const value: JobContextType = useMemo(
    () => ({
      job: contextData,
      setJobDetails: setContextData,
    }),
    [contextData],
  );

  return <JobContext value={value}>{children}</JobContext>;
}

export function useJob() {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJob must be used within an JobProvider');
  }
  return context;
}

export default JobContext;
