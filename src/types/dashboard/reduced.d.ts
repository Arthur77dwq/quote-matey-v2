import { JobStatus, QuoteStatus } from '@prisma/client';

import { TemplateMeta } from './template';

export type QuoteAction =
  | {
      type: 'quote_change';
      payload: { prev: string; value: string };
    }
  | {
      type: 'quote_status_change';
      payload: {
        status: QuoteStatus;
      };
    }
  | {
      type: 'quote_template_change';
      payload: {
        template: { id: string; name: TemplateMeta['name'] };
      };
    };

export type JobAction =
  | {
      type: 'job_title_change';
      payload: { prev: string; value: string };
    }
  | {
      type: 'job_status_change';
      payload: {
        status: JobStatus;
      };
    };
