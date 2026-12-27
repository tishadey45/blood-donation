"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  searchPublicDonors,
  type PaginationMeta,
  type PublicDonor,
} from "../../lib/api";
import { normalizePageAfterRefresh } from "../../lib/donation-request-pagination";
import {
  DONOR_SEARCH_PAGE_SIZE,
  getDonorSearchError,
  getDonorSearchPaginationState,
  validateDonorSearchCriteria,
  type DonorSearchCriteria,
  type DonorSearchFormValues,
} from "../../lib/donor-search";
import { BloodGroupSelect } from "../forms/blood-group-select";
import { DistrictSelect } from "../locations/district-select";
import { UpazilaSelect } from "../locations/upazila-select";
import DonorCard from "./donor-card";

const INITIAL_META: PaginationMeta = {
  page: 1,
  pageSize: DONOR_SEARCH_PAGE_SIZE,
  total: 0,
};

export default function DonorSearchPage() {
  const [form, setForm] = useState<DonorSearchFormValues>({
    bloodGroup: "",
    district: "",
    upazila: "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  const [submittedCriteria, setSubmittedCriteria] =
    useState<DonorSearchCriteria | null>(null);
  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(INITIAL_META);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!submittedCriteria) {
      return;
    }

    let active = true;

    async function loadDonors() {
      try {
        const result = await searchPublicDonors({
          ...submittedCriteria,
          page,
          pageSize: DONOR_SEARCH_PAGE_SIZE,
        });
        if (!active) {
          return;
        }

        const adjustment = normalizePageAfterRefresh({
          page,
          pageSize: DONOR_SEARCH_PAGE_SIZE,
          total: result.meta.total,
          itemCount: result.items.length,
        });

        if (adjustment.needsRefetch && adjustment.page !== page) {
          setPage(adjustment.page);
          return;
        }

        setDonors(result.items);
        setMeta(result.meta);
        setErrorMessage(null);
        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        setErrorMessage(getDonorSearchError(error));
        setLoading(false);
      }
    }

    void loadDonors();
    return () => {
      active = false;
    };
  }, [submittedCriteria, page, retryKey]);

  function handleDistrictChange(value: string) {
    setForm((current) => ({
      ...current,
      district: value,
      upazila: "",
    }));
    if (formError) {
      setFormError(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) {
      return;
    }

    const validation = validateDonorSearchCriteria(form);
    if (!validation.valid || !validation.criteria) {
      setFormError(validation.error);
      return;
    }

    setFormError(null);
    setSubmittedCriteria(validation.criteria);
    setPage(1);
    setLoading(true);
    setErrorMessage(null);
  }

  function handlePageChange(nextPage: number) {
    if (!submittedCriteria || loading) {
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    setPage(nextPage);
  }

  function handleRetry() {
    if (!submittedCriteria || loading) {
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    setRetryKey((current) => current + 1);
  }

  const hasSearched = submittedCriteria !== null;
  const { totalPages, canGoPrevious, canGoNext } =
    getDonorSearchPaginationState(
      page,
      meta.total,
      DONOR_SEARCH_PAGE_SIZE,
      loading,
    );

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
          Public Search
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Search Donors
        </h1>
        <p className="mt-3 text-base leading-7 text-slate-600">
          Find active donors by blood group, district, or upazila. No donor
          information is shown until you submit a search.
        </p>
      </header>

      <section
        aria-label="Donor search filters"
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-5 md:grid-cols-3">
            <BloodGroupSelect
              id="donor-search-blood-group"
              label="Blood Group"
              value={form.bloodGroup}
              onChange={(value) => {
                setForm((current) => ({ ...current, bloodGroup: value }));
                if (formError) {
                  setFormError(null);
                }
              }}
              disabled={loading}
            />
            <DistrictSelect
              id="donor-search-district"
              label="District"
              value={form.district}
              onChange={handleDistrictChange}
              disabled={loading}
            />
            <UpazilaSelect
              id="donor-search-upazila"
              label="Upazila"
              district={form.district}
              value={form.upazila}
              onChange={(value) => {
                setForm((current) => ({ ...current, upazila: value }));
                if (formError) {
                  setFormError(null);
                }
              }}
              disabled={loading}
            />
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Use one or more filters. Selecting a district enables its
              upazilas, and changing the district clears the selected upazila.
            </p>
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400 motion-reduce:transition-none"
            >
              {loading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                  />
                  Searching...
                </>
              ) : (
                "Search"
              )}
            </button>
          </div>

          {formError ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-800"
            >
              {formError}
            </p>
          ) : null}
        </form>
      </section>

      <section
        aria-label="Donor search results"
        aria-live="polite"
        aria-busy={loading}
        className="mt-8"
      >
        {!hasSearched ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Start your donor search
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Choose a blood group, district, or upazila and click Search to
              see matching active donors.
            </p>
          </section>
        ) : loading ? (
          <div
            role="status"
            aria-label="Loading donor search results"
            aria-busy="true"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            <span className="sr-only">Loading donor search results...</span>
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                aria-hidden="true"
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />
                  <div className="w-full pt-1">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                    <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  </div>
                </div>
                <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <section
            role="alert"
            className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Unable to search donors
            </h2>
            <p className="mt-2 text-sm leading-6 text-red-700">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              Try again
            </button>
          </section>
        ) : donors.length === 0 ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              No donors found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              No active donors match the selected filters. Try broadening your
              search criteria.
            </p>
          </section>
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Matching Donors
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {meta.total} donor{meta.total === 1 ? "" : "s"} found
                </p>
              </div>
              {submittedCriteria.bloodGroup ||
              submittedCriteria.district ||
              submittedCriteria.upazila ? (
                <p className="text-sm text-slate-500">
                  {[submittedCriteria.bloodGroup, submittedCriteria.district, submittedCriteria.upazila]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
            </div>

            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {donors.map((donor) => (
                <li key={donor.id} className="h-full">
                  <DonorCard donor={donor} />
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-slate-600">
                Page {page} of {totalPages} · {meta.total} donor
                {meta.total === 1 ? "" : "s"} found
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canGoPrevious}
                  onClick={() => handlePageChange(Math.max(1, page - 1))}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!canGoNext}
                  onClick={() => handlePageChange(page + 1)}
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
