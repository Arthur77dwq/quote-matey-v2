import { logger } from '@/lib/logger';

import { ApiError } from './error';

export function withApiErrorHandler<TArgs extends unknown[], TResult>(
  callback: (...args: TArgs) => Promise<TResult>,
) {
  return async (...args: TArgs): Promise<TResult> => {
    try {
      return await callback(...args);
    } catch (error) {
      if (error instanceof ApiError) {
        logger.error('API Error:', {
          message: error.message,
          status: error.status,
          data: error.data,
        });
      } else {
        logger.error(`Unexpected API Error: ${error}`);
      }

      throw error;
    }
  };
}
