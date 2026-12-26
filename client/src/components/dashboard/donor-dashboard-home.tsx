"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ApiError,
  listDonationRequests,
  type AuthSession,
  type DonationRequest,
} from "../../lib/api";
import DonationRequestTable from "../donation-requests/donation-request-table";

export default function DonorDashboardHome({ session }: { session: AuthSession }) {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const refreshRequests = useCallback(async () => {
    try {
      const result = await listDonationRequests(session.token, {
        page: 1,
        pageSize: 3,
      });
      setRequests(result.items.slice(0, 3));
      setErrorMessage(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 0) {
        setErrorMessage(
          "Unable to reach the server. Please check your connection and try again.",
        );
      } else {
        setErrorMessage("Unable to refresh your donation requests. Please try again.");
      }
    }
  }, [session.token]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const result = await listDonationRequests(session.token, {
          page: 1,
          pageSize: 3,
        });
        if (!active) {
          return;
        }
        setRequests(result.items.slice(0, 3));
        setErrorMessage(null);
        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && (error.status === 0 || error.code === "NETWORK_ERROR")) {
          setErrorMessage(
            "Unable to reach the server. Please check your connection and try again.",
          );
        } else if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          setErrorMessage("Your session is no longer valid. Please sign in again.");
        } else {
          setErrorMessage("Unable to load your donation requests. Please try again.");
        }
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [session.token, retryKey]);

  const displayName = session.user.name?.trim() || "Donor";

  return (
    <main>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">
            Donor Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {displayName}!
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Track your recent blood donation requests and manage their progress.
          </p>
        </div>

        <Link
          href="/dashboard/create-donation-request"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Create Donation Request
        </Link>
      </header>

      {loading ? (
        <section
          role="status"
          className="mt-8 flex min-h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">
            Loading recent donation requests...
          </p>
        </section>
      ) : errorMessage ? (
        <section
          role="alert"
          className="mt-8 rounded-2xl border border-red-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Unable to load recent donation requests
          </h2>
          <p className="mt-2 text-sm leading-6 text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setErrorMessage(null);
              setRetryKey((current) => current + 1);
            }}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Try again
          </button>
        </section>
      ) : requests.length > 0 ? (
        <section aria-labelledby="recent-requests-heading" className="mt-8">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="recent-requests-heading"
                className="text-lg font-bold tracking-tight text-slate-900"
              >
                Recent Donation Requests
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Your three most recent requests, newest first.
              </p>
            </div>
          </div>
          <DonationRequestTable
            requests={requests}
            user={{ id: session.user.id, role: session.user.role }}
            token={session.token}
            onRefresh={refreshRequests}
          />
        </section>
      ) : null}

      <div className="mt-6">
        <Link
          href="/dashboard/my-donation-requests"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          View My All Requests
        </Link>
      </div>
    </main>
  );
}
