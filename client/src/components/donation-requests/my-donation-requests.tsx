"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  listDonationRequests,
  type DonationRequest,
  type PaginationMeta,
} from "../../lib/api";
import {
  DONATION_REQUEST_STATUSES,
  type DonationRequestStatus,
} from "../../lib/domain";
import { useAuth } from "../auth/auth-provider";
import { normalizePageAfterRefresh } from "../../lib/donation-request-pagination";
import { canAccessSharedDonationRequests } from "../../lib/donation-request-permissions";
import DonationRequestTable from "./donation-request-table";

const PAGE_SIZE = 10;

const STATUS_LABELS: Record<DonationRequestStatus, string> = {
  pending: "Pending",
  inprogress: "In Progress",
  done: "Done",
  canceled: "Canceled",
};

function getListError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return "You do not have permission to view these donation requests. Please sign in again.";
    }
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (error.status >= 500) {
      return "Unable to load your donation requests right now. Please try again later.";
    }
  }
  return "Unable to load your donation requests. Please try again.";
}

export default function MyDonationRequests({
  mode = "donor",
}: {
  mode?: "donor" | "shared";
}) {
  const { session, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<DonationRequestStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const token = session?.token;
  const isSharedMode = mode === "shared";
  const isAdmin = session?.user.role === "ADMIN";
  const hasAccess = session
    ? isSharedMode
      ? canAccessSharedDonationRequests(session.user)
      : session.user.role === "DONOR" && session.user.status === "ACTIVE"
    : false;
  const showUpdated = searchParams.get("updated") === "1";

  const refreshList = useCallback(async () => {
    if (!token) {
      return;
    }
    try {
      const result = await listDonationRequests(token, {
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
      });
      const adjustment = normalizePageAfterRefresh({
        page,
        pageSize: PAGE_SIZE,
        total: result.meta.total,
        itemCount: result.items.length,
      });

      setRequests(result.items);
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
    if (!token || !hasAccess) {
      return;
    }

    let active = true;

    async function initialize() {
      try {
        const result = await listDonationRequests(token!, {
          page,
          pageSize: PAGE_SIZE,
          status: statusFilter || undefined,
        });
        if (!active) {
          return;
        }
        setRequests(result.items);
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
  }, [token, hasAccess, page, statusFilter, retryKey]);

  if (authLoading || !session) {
    return (
      <main>
        <div
          role="status"
          className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">
            Loading donation requests...
          </p>
        </div>
      </main>
    );
  }

  if (!hasAccess) {
    return (
      <main>
        <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {isSharedMode
              ? "Admin or Volunteer access required"
              : "Donor access required"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {isSharedMode
              ? "This page is available to admin and volunteer accounts only."
              : "This page is available to donor accounts only."}
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Back to Dashboard
          </Link>
        </section>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil(meta.total / PAGE_SIZE));
  const canGoPrevious = page > 1 && !loading;
  const canGoNext = page < totalPages && !loading;

  return (
    <main>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            {isSharedMode
              ? isAdmin
                ? "Admin Dashboard"
                : "Volunteer Dashboard"
              : "Donor Dashboard"}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {isSharedMode
              ? "All Blood Donation Requests"
              : "My Donation Requests"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {isSharedMode
              ? isAdmin
                ? "View and manage donation requests from all users."
                : "View all donation requests and update their status."
              : "View and manage all donation requests you have created."}
          </p>
        </header>

        <div className="flex flex-wrap items-end gap-3">
          {!isSharedMode ? (
            <Link
              href="/dashboard/create-donation-request"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              Create Donation Request
            </Link>
          ) : null}
          <div>
            <label
              htmlFor="request-status-filter"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Status
            </label>
            <select
              id="request-status-filter"
              value={statusFilter}
              onChange={(event) => {
                setLoading(true);
                setStatusFilter(event.target.value as DonationRequestStatus | "");
                setPage(1);
              }}
              disabled={loading}
              className="w-full min-w-40 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/30 disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="">All statuses</option>
              {DONATION_REQUEST_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {showUpdated ? (
        <p
          role="status"
          className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          Donation request updated successfully.
        </p>
      ) : null}

      <div className="mt-8">
        {loading ? (
          <div
            role="status"
            className="flex min-h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-600">
              Loading donation requests...
            </p>
          </div>
        ) : errorMessage ? (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Unable to load donation requests
            </h2>
            <p className="mt-2 text-sm leading-6 text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setErrorMessage(null);
                setRetryKey((current) => current + 1);
              }}
              className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Try again
            </button>
          </section>
        ) : requests.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              No donation requests found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              {statusFilter
                ? "No requests match the selected status. Try a different filter."
                : isSharedMode
                  ? "No donation requests have been created yet."
                  : "You have not created any donation requests yet."}
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Back to Dashboard
            </Link>
          </section>
        ) : (
          <>
            <DonationRequestTable
              requests={requests}
              user={{ id: session.user.id, role: session.user.role }}
              token={session.token}
              onRefresh={refreshList}
              showRequester={isSharedMode}
            />

            <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-slate-600">
                Page {page} of {totalPages} · {meta.total} total request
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
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
