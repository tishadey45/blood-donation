"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  listAdminUsers,
  updateAdminUserRole,
  updateAdminUserStatus,
  type AdminUser,
  type AuthSession,
  type PaginationMeta,
} from "../../lib/api";
import {
  getAdminUsersPageForFilterChange,
  normalizeAdminUsersPage,
  ADMIN_USERS_DEFAULT_PAGE_SIZE,
} from "../../lib/admin-user-pagination";
import {
  getAvailableUserActions,
  type AdminUserAction,
} from "../../lib/admin-user-permissions";
import AccountStatusBadge from "./account-status-badge";
import UserActionConfirmModal from "./user-action-confirm-modal";
import UserActionsMenu from "./user-actions-menu";
import UserRoleBadge from "./user-role-badge";

const PAGE_SIZE = ADMIN_USERS_DEFAULT_PAGE_SIZE;

function getListError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return "You do not have permission to view users. Please sign in with an admin account.";
    }
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (error.status >= 500) {
      return "Unable to load users right now. Please try again later.";
    }
  }
  return "Unable to load users. Please try again.";
}

function getMutationError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Unable to update this user. Please try again.";
  }

  if (error.status === 409) {
    return (
      error.message ||
      "This action conflicts with the current admin rules. The last active Admin cannot be blocked or demoted."
    );
  }
  if (error.status === 404) {
    return "This user no longer exists. Refresh the list and try again.";
  }
  if (error.status === 403) {
    return "You do not have permission to manage users.";
  }
  if (error.status === 401) {
    return "Your session has expired. Please sign in again.";
  }
  if (error.status === 400) {
    return "This action is not valid for the selected user.";
  }
  if (error.status === 0 || error.code === "NETWORK_ERROR") {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (error.status >= 500) {
    return "Unable to update this user right now. Please try again later.";
  }
  return "Unable to update this user. Please try again.";
}

function getInitials(name: string, email: string): string {
  const source = (name || email || "?").trim();
  if (!source) {
    return "?";
  }
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getSafeAvatarUrl(avatar: string | null): string | null {
  if (!avatar || !/^https?:\/\//i.test(avatar)) {
    return null;
  }
  return avatar;
}

function UserAvatar({ user }: { user: AdminUser }) {
  const avatarUrl = getSafeAvatarUrl(user.avatar);

  return (
    <span
      role="img"
      aria-label={`${user.name || user.email} avatar`}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#101E32] bg-cover bg-center text-xs font-bold text-white"
      style={
        avatarUrl ? { backgroundImage: `url(${JSON.stringify(avatarUrl)})` } : undefined
      }
    >
      {avatarUrl ? null : getInitials(user.name, user.email)}
    </span>
  );
}

interface SelectedAction {
  user: AdminUser;
  action: AdminUserAction;
}

function getSuccessMessage(action: AdminUserAction, user: AdminUser): string {
  const label = user.name || user.email;
  switch (action) {
    case "block":
      return `${label} has been blocked.`;
    case "unblock":
      return `${label} has been unblocked.`;
    case "make-volunteer":
      return `${label} is now a Volunteer.`;
    case "make-admin":
      return `${label} is now an Admin.`;
  }
}

export default function AdminAllUsers({ session }: { session: AuthSession }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVE" | "BLOCKED">("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState<SelectedAction | null>(null);
  const [mutating, setMutating] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const token = session.token;

  const refreshList = useCallback(async () => {
    try {
      const result = await listAdminUsers(token, {
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
      });
      const adjustment = normalizeAdminUsersPage({
        page,
        pageSize: PAGE_SIZE,
        total: result.meta.total,
        itemCount: result.items.length,
      });

      setUsers(result.items);
      setMeta(result.meta);
      setErrorMessage(null);

      if (adjustment.needsRefetch && adjustment.page !== page) {
        setLoading(true);
        setPage(adjustment.page);
      }
    } catch (error) {
      setErrorMessage(getListError(error));
    }
  }, [token, page, statusFilter]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const result = await listAdminUsers(token, {
          page,
          pageSize: PAGE_SIZE,
          status: statusFilter || undefined,
        });
        if (!active) {
          return;
        }
        setUsers(result.items);
        setMeta(result.meta);
        setErrorMessage(null);
        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        setErrorMessage(getListError(error));
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [token, page, statusFilter, retryKey]);

  function openAction(user: AdminUser, action: AdminUserAction) {
    setMutationError(null);
    setSelectedAction({ user, action });
  }

  function closeActionModal() {
    if (mutating) {
      return;
    }
    setSelectedAction(null);
    setMutationError(null);
  }

  async function confirmAction() {
    if (!selectedAction || mutating) {
      return;
    }

    const { user, action } = selectedAction;
    setMutating(true);
    setMutationError(null);
    setFeedback(null);

    try {
      if (action === "block") {
        await updateAdminUserStatus(token, user.id, "BLOCKED");
      } else if (action === "unblock") {
        await updateAdminUserStatus(token, user.id, "ACTIVE");
      } else if (action === "make-volunteer") {
        await updateAdminUserRole(token, user.id, "VOLUNTEER");
      } else {
        await updateAdminUserRole(token, user.id, "ADMIN");
      }

      setSelectedAction(null);
      setFeedback(getSuccessMessage(action, user));
      await refreshList();
    } catch (error) {
      setMutationError(getMutationError(error));
    } finally {
      setMutating(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(meta.total / PAGE_SIZE));
  const canGoPrevious = page > 1 && !loading;
  const canGoNext = page < totalPages && !loading;

  function renderActions(user: AdminUser) {
    const actions = getAvailableUserActions(user, session.user.id);

    if (actions.length === 0) {
      return (
        <span className="text-xs font-medium text-slate-500">Current account</span>
      );
    }

    return (
      <UserActionsMenu
        userName={user.name || user.email}
        actions={actions}
        disabled={mutating}
        onSelect={(action) => openAction(user, action)}
      />
    );
  }

  return (
    <main className="space-y-6">
      <header className="rounded-2xl border border-slate-200/70 bg-[#F5F7FA] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#276EF1]">
              Admin Dashboard
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#101E32] sm:text-3xl">
              All Users
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              View registered users and manage account access and roles.
            </p>
          </div>

          <div className="w-full sm:w-auto">
            <label
              htmlFor="admin-user-status-filter"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Status
            </label>
            <select
              id="admin-user-status-filter"
              value={statusFilter}
              onChange={(event) => {
                setLoading(true);
                setStatusFilter(event.target.value as "" | "ACTIVE" | "BLOCKED");
                setPage(getAdminUsersPageForFilterChange());
              }}
              disabled={loading}
              className="w-full min-w-44 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#101E32] focus:border-[#276EF1] focus:outline-none focus:ring-2 focus:ring-[#276EF1]/30 disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </div>
        </div>
      </header>

      {feedback ? (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {feedback}
        </p>
      ) : null}

      {loading ? (
        <section
          role="status"
          aria-busy="true"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <span className="sr-only">Loading users...</span>
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex items-center gap-4 rounded-xl border border-slate-100 p-3"
              >
                <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  <div className="h-3 w-56 max-w-full animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : errorMessage ? (
        <section
          role="alert"
          className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold tracking-tight text-[#101E32]">
            Unable to load users
          </h2>
          <p className="mt-2 text-sm leading-6 text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setErrorMessage(null);
              setRetryKey((current) => current + 1);
            }}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-[#276EF1] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1f5bd0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#276EF1] focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Try again
          </button>
        </section>
      ) : users.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-lg font-bold tracking-tight text-[#101E32]">
            No users found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            {statusFilter
              ? "No users match the selected status. Try a different filter."
              : "No registered users were found."}
          </p>
        </section>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Avatar
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Email
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 align-middle">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-4">
                      <UserAvatar user={user} />
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-[#101E32]">
                        {user.name || "Unnamed user"}
                      </p>
                    </td>
                    <td className="max-w-64 px-4 py-4">
                      <p className="break-all text-slate-600">{user.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <UserRoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-4">
                      <AccountStatusBadge status={user.status} />
                    </td>
                    <td className="px-4 py-4">{renderActions(user)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-4 lg:hidden">
            {users.map((user) => (
              <li
                key={user.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar user={user} />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101E32]">
                        {user.name || "Unnamed user"}
                      </p>
                      <p className="break-all text-sm text-slate-600">{user.email}</p>
                    </div>
                  </div>
                  {renderActions(user)}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <UserRoleBadge role={user.role} />
                  <AccountStatusBadge status={user.status} />
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-slate-600">
              Page {page} of {totalPages} · {meta.total} total user
              {meta.total === 1 ? "" : "s"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canGoPrevious}
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.max(1, current - 1));
                }}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#276EF1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => {
                  setLoading(true);
                  setPage((current) => current + 1);
                }}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#276EF1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {selectedAction ? (
        <UserActionConfirmModal
          user={selectedAction.user}
          action={selectedAction.action}
          loading={mutating}
          error={mutationError}
          onCancel={closeActionModal}
          onConfirm={() => void confirmAction()}
        />
      ) : null}
    </main>
  );
}
