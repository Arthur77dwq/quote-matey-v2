import { JOBDETAILS } from '@/types/dashboard';
import { JobAction, QuoteAction } from '@/types/dashboard/reduced';

const Job = {
  reducer: (state: JOBDETAILS, action: QuoteAction | JobAction): JOBDETAILS => {
    switch (action.type) {
      case 'quote_change':
        return {
          ...state,
          quote: {
            ...state.quote,
            content: state.quote.content.replace(
              action.payload.prev,
              action.payload.value,
            ),
          },
        };
      case 'quote_status_change':
        return {
          ...state,
          quote: { ...state.quote, status: action.payload.status },
        };
      case 'quote_template_change':
        return {
          ...state,
          quote: { ...state.quote, template: action.payload.template },
        };
      case 'job_status_change':
        return { ...state, status: action.payload.status };
      case 'job_title_change':
        return {
          ...state,
          title: state.title.replace(action.payload.prev, action.payload.value),
        };
    }
  },
  initialData: {} as JOBDETAILS,
};

export { Job };
