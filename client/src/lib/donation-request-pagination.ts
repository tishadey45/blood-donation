export interface PaginationRefreshInput {
  page: number;
  pageSize: number;
  total: number;
  itemCount: number;
}

export interface PageAdjustment {
  page: number;
  needsRefetch: boolean;
  isEmpty: boolean;
}

export function normalizePageAfterRefresh({
  page,
  pageSize,
  total,
  itemCount,
}: PaginationRefreshInput): PageAdjustment {
  if (total <= 0) {
    return { page, needsRefetch: false, isEmpty: true };
  }

  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  if (itemCount === 0 && page > lastPage) {
    return { page: lastPage, needsRefetch: true, isEmpty: false };
  }

  return { page, needsRefetch: false, isEmpty: itemCount === 0 };
}
