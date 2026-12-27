export const ADMIN_USERS_DEFAULT_PAGE = 1;
export const ADMIN_USERS_DEFAULT_PAGE_SIZE = 20;

export interface AdminUsersPageAdjustment {
  page: number;
  needsRefetch: boolean;
  isEmpty: boolean;
}

export function getAdminUsersPageForFilterChange(): number {
  return ADMIN_USERS_DEFAULT_PAGE;
}

export function normalizeAdminUsersPage({
  page,
  pageSize,
  total,
  itemCount,
}: {
  page: number;
  pageSize: number;
  total: number;
  itemCount: number;
}): AdminUsersPageAdjustment {
  if (total <= 0) {
    return { page, needsRefetch: false, isEmpty: true };
  }

  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  if (itemCount === 0 && page > lastPage) {
    return { page: lastPage, needsRefetch: true, isEmpty: false };
  }

  return { page, needsRefetch: false, isEmpty: itemCount === 0 };
}
