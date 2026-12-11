import { Prisma } from '@prisma/client';

import { logger } from '@/lib/logger';

import { DatabaseError } from './error';

export function withDatabaseErrorHandler<TArgs extends unknown[], TResult>(
  callback: (...args: TArgs) => Promise<TResult>,
) {
  return async (...args: TArgs): Promise<TResult> => {
    try {
      return await callback(...args);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        logger.error('Prisma Database Error', {
          code: error.code,
          message: error.message,
          meta: error.meta,
        });

        throw new DatabaseError(
          'Database operation failed',
          error.code,
          error.meta,
        );
      }

      if (error instanceof Prisma.PrismaClientValidationError) {
        logger.error('Prisma Validation Error', {
          message: error.message,
        });

        throw new DatabaseError('Invalid database operation');
      }

      logger.error(`Unexpected Database Error ${error}`);

      throw new DatabaseError('Database operation failed');
    }
  };
}
