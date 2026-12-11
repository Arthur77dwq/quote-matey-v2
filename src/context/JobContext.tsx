import { JobStatus, QuoteStatus } from '@prisma/client';
import {
  ActionDispatch,
  createContext,
  ReactNode,
  useContext,
  useMemo,
  useReducer,
} from 'react';

import { Job } from '@/reducers/job.reducer';
import { JobContextType, JOBDETAILS } from '@/types/dashboard';
import { JobAction, QuoteAction } from '@/types/dashboard/reduced';
import { TemplateMeta } from '@/types/dashboard/template';

const JobContext = createContext<JobContextType | null>(null);

function getActions(
  dispatch: ActionDispatch<[action: QuoteAction | JobAction]>,
) {
  const changeQuote = ({ prev, value }: { prev: string; value: string }) => {
    dispatch({
      type: 'quote_change',
      payload: { prev, value },
    });
  };

  const changeQuoteStatus = (status: QuoteStatus) => {
    dispatch({ type: 'quote_status_change', payload: { status } });
  };

  const changeQuoteTemplate = ({
    id,
    name,
  }: {
    id: string;
    name: TemplateMeta['name'];
  }) => {
    dispatch({
      type: 'quote_template_change',
      payload: { template: { name, id } },
    });
  };

  const changeJobTitle = ({ prev, value }: { prev: string; value: string }) => {
    dispatch({
      type: 'job_title_change',
      payload: { prev, value },
    });
  };

  const changeJobStatus = (status: JobStatus) => {
    dispatch({
      type: 'job_status_change',
      payload: { status },
    });
  };
  return {
    job: { changeJobTitle, changeJobStatus },
    quote: { changeQuote, changeQuoteStatus, changeQuoteTemplate },
  };
}

export function JobProvider({
  children,
  initialJob,
}: {
  children: ReactNode;
  initialJob?: JOBDETAILS;
}) {
  const [job, dispatch] = useReducer(
    Job.reducer,
    initialJob || ({} as JOBDETAILS),
  );

  const actions = useMemo(() => getActions(dispatch), [dispatch]);

  const value: JobContextType = useMemo(
    () => ({
      job,
      actions,
    }),
    [job, actions],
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
