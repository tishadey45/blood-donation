import { z } from 'zod';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const paginationQuerySchema = z
  .object({
    page: z.coerce
      .number({ error: 'page must be a number' })
      .int('page must be an integer')
      .min(1, 'page must be at least 1')
      .default(DEFAULT_PAGE),
    pageSize: z.coerce
      .number({ error: 'pageSize must be a number' })
      .int('pageSize must be an integer')
      .min(1, 'pageSize must be at least 1')
      .max(MAX_PAGE_SIZE, `pageSize must be at most ${MAX_PAGE_SIZE}`)
      .default(DEFAULT_PAGE_SIZE),
  })
  .strict();

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
}

export interface PaginationParams {
  skip: number;
  limit: number;
  meta: PaginationMeta;
}

export function resolvePagination(query: PaginationQuery, total: number): PaginationParams {
  return {
    skip: (query.page - 1) * query.pageSize,
    limit: query.pageSize,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
    },
  };
}
