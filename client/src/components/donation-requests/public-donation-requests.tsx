"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  listPublicDonationRequests,
  type PaginationMeta,
  type PublicDonationRequest,
} from "../../lib/api";
import { normalizePageAfterRefresh } from "../../lib/donation-request-pagination";
import { formatDate, formatTime } from "../../lib/format";
import {
  PUBLIC_DONATION_REQUESTS_PAGE_SIZE,
  getPublicDonationRequestsError,
  getPublicPaginationState,
} from "../../lib/public-donation-requests";

const INITIAL_META: PaginationMeta = {
  page: 1,
  pageSize: PUBLIC_DONATION_REQUESTS_PAGE_SIZE,
  total: 0,
};

export default function PublicDonationRequests() {
  const [requests, setRequests] = useState<PublicDonationRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(INITIAL_META);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const result = await listPublicDonationRequests({
          page,
          pageSize: PUBLIC_DONATION_REQUESTS_PAGE_SIZE,
        });
        if (!active) {
          return;
        }

        const adjustment = normalizePageAfterRefresh({
          page,
          pageSize: PUBLIC_DONATION_REQUESTS_PAGE_SIZE,
          total: result.meta.total,
          itemCount: result.items.length,
        });

        if (adjustment.needsRefetch && adjustment.page !== page) {
          setPage(adjustment.page);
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
        setErrorMessage(getPublicDonationRequestsError(error));
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [page, retryKey]);

  const { totalPages, canGoPrevious, canGoNext } = getPublicPaginationState(
    page,
    meta.total,
    PUBLIC_DONATION_REQUESTS_PAGE_SIZE,
    loading,
  );

  function handleRetry() {
    setLoading(true);
    setErrorMessage(null);
    setRetryKey((current) => current + 1);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
          Public Listing
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Blood Donation Requests
        </h1>
        <p className="mt-3 text-base leading-7 text-slate-600">
          Browse pending blood donation requests from across the community. Sign
          in to view full details or respond to a request.
        </p>
      </header>

      <section className="mt-8" aria-label="Pending blood donation requests">
        {loading ? (
          <div
            role="status"
            aria-label="Loading pending donation requests"
            aria-busy="true"
            className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
          >
            <span className="sr-only">Loading pending donation requests...</span>
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-full">
                    <div className="h-3 w-24 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                    <div className="mt-3 h-6 w-2/3 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  </div>
                  <div className="h-9 w-14 shrink-0 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
                </div>
                <div className="mt-6 space-y-4">
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-4 w-3/5 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                </div>
                <div className="mt-6 h-10 w-full animate-pulse rounded-lg bg-slate-200 motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <section
            role="alert"
            className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Unable to load donation requests
            </h2>
            <p className="mt-2 text-sm leading-6 text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              Try again
            </button>
          </section>
        ) : requests.length === 0 ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              No pending donation requests
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              There are currently no pending blood donation requests. Please
              check back later.
            </p>
          </section>
        ) : (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {requests.map((request) => (
                <li key={request.id} className="h-full">
                  <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-lg hover:shadow-red-900/5 motion-reduce:transform-none motion-reduce:transition-none">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Recipient Name
                        </p>
                        <h2 className="mt-1 break-words text-lg font-bold tracking-tight text-slate-900">
                          {request.recipientName}
                        </h2>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Blood Group
                        </p>
                        <span className="mt-1 inline-flex rounded-md bg-red-50 px-2.5 py-1 text-sm font-bold text-red-700 ring-1 ring-inset ring-red-100">
                          {request.bloodGroup}
                        </span>
                      </div>
                    </div>

                    <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Location
                        </dt>
                        <dd className="mt-1 text-slate-700">
                          {request.recipientDistrict}, {request.recipientUpazila}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Donation Date
                        </dt>
                        <dd className="mt-1 text-slate-700">
                          {formatDate(request.donationDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Donation Time
                        </dt>
                        <dd className="mt-1 text-slate-700">
                          {formatTime(request.donationTime)}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-auto pt-6">
                      <Link
                        href={`/donation-requests/${encodeURIComponent(request.id)}`}
                        aria-label={`View details for ${request.recipientName}`}
                        className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
                      >
                        View
                      </Link>
                    </div>
                  </article>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-slate-600">
                Page {page} of {totalPages} · {meta.total} pending request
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
      </section>
    </main>
  );
}
