"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  createFunding,
  getFundingSummary,
  listFunds,
  verifyFunding,
  type FundingRecord,
  type PaginationMeta,
} from "../../lib/api";
import { normalizePageAfterRefresh } from "../../lib/donation-request-pagination";
import { formatCurrencyBDT } from "../../lib/format";
import {
  getSafeHttpsPaymentUrl,
  type ValidatedFundingInput,
} from "../../lib/funding-validation";
import { useAuth } from "../auth/auth-provider";
import DashboardStatCard from "../dashboard/stat-card";
import FundingTable from "./funding-table";
import GiveFundModal from "./give-fund-modal";

const PAGE_SIZE = 10;
const PENDING_TRANSACTION_STORAGE_KEY =
  "blood-donation:funding-pending-transaction-id";

type VerificationKind =
  | "verifying"
  | "success"
  | "failed"
  | "canceled"
  | "pending"
  | "missing"
  | "unavailable";

interface VerificationState {
  kind: VerificationKind;
  message: string;
  canRetry: boolean;
}

interface VerificationContext {
  transactionId: string;
  valId?: string;
}

function readStoredTransactionId(): string | null {
  try {
    return (
      window.sessionStorage
        .getItem(PENDING_TRANSACTION_STORAGE_KEY)
        ?.trim() || null
    );
  } catch {
    return null;
  }
}

function storeTransactionId(transactionId: string): void {
  try {
    window.sessionStorage.setItem(PENDING_TRANSACTION_STORAGE_KEY, transactionId);
  } catch {
    // Storage may be unavailable; the return query can still provide tran_id.
  }
}

function clearStoredTransactionId(): void {
  try {
    window.sessionStorage.removeItem(PENDING_TRANSACTION_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

function getFundingListError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (error.status >= 500) {
      return "Unable to load funding history right now. Please try again later.";
    }
  }
  return "Unable to load funding history. Please try again.";
}

function getFundingSummaryError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please try again.";
    }
    if (error.status >= 500) {
      return "Unable to load total funds right now. Please try again later.";
    }
  }
  return "Unable to load total funds. Please try again.";
}

function getCreateFundingError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      return "Please check the funding amount and contact details and try again.";
    }
    if (error.status === 503) {
      return "Payment gateway is unavailable right now. Please try again later.";
    }
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (error.status >= 500) {
      return "Unable to start payment right now. Please try again later.";
    }
  }
  return "Unable to start payment right now. Please try again.";
}

function getVerificationTone(kind: VerificationKind): string {
  if (kind === "success") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (kind === "failed" || kind === "canceled") {
    return "border-red-200 bg-red-50 text-red-800";
  }
  return "border-amber-200 bg-amber-50 text-amber-800";
}

export default function FundingPage() {
  const { session, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "/dashboard/funding";
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status") ?? "";
  const tranIdParam = searchParams.get("tran_id")?.trim() ?? "";
  const valIdParam = searchParams.get("val_id")?.trim() ?? "";

  const [records, setRecords] = useState<FundingRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [totalFunding, setTotalFunding] = useState<number | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryRetryKey, setSummaryRetryKey] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const [giveModalOpen, setGiveModalOpen] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const initRef = useRef(false);

  const [verification, setVerification] = useState<VerificationState | null>(
    null,
  );
  const verificationAttemptedRef = useRef<string | null>(null);
  const lastVerificationRef = useRef<VerificationContext | null>(null);
  const verifyInFlightRef = useRef(false);

  const token = session?.token;

  const removeReturnParams = useCallback(() => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("status");
    next.delete("tran_id");
    next.delete("val_id");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [pathname, router, searchParams]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    async function loadFunds() {
      try {
        const result = await listFunds(token!, {
          page,
          pageSize: PAGE_SIZE,
        });
        if (!active) {
          return;
        }

        const adjustment = normalizePageAfterRefresh({
          page,
          pageSize: PAGE_SIZE,
          total: result.meta.total,
          itemCount: result.items.length,
        });

        if (adjustment.needsRefetch && adjustment.page !== page) {
          setPage(adjustment.page);
          return;
        }

        setRecords(result.items);
        setMeta(result.meta);
        setListError(null);
        setListLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await logout().catch(() => undefined);
          router.replace("/login");
          return;
        }
        setListError(getFundingListError(error));
        setListLoading(false);
      }
    }

    void loadFunds();
    return () => {
      active = false;
    };
  }, [token, page, retryKey, refreshKey, logout, router]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    async function loadSummary() {
      try {
        const result = await getFundingSummary(token!);
        if (!active) {
          return;
        }
        setTotalFunding(result.totalFunding);
        setSummaryError(null);
        setSummaryLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await logout().catch(() => undefined);
          router.replace("/login");
          return;
        }
        setSummaryError(getFundingSummaryError(error));
        setSummaryLoading(false);
      }
    }

    void loadSummary();
    return () => {
      active = false;
    };
  }, [token, summaryRetryKey, refreshKey, logout, router]);

  const runVerification = useCallback(
    async (transactionId: string, valId?: string) => {
      if (!token || verifyInFlightRef.current) {
        return;
      }

      if (!transactionId) {
        setVerification({
          kind: "missing",
          message:
            "We could not verify this payment because the transaction reference is missing. If you completed a payment, check your funding history shortly.",
          canRetry: false,
        });
        return;
      }

      verifyInFlightRef.current = true;
      lastVerificationRef.current = {
        transactionId,
        ...(valId ? { valId } : {}),
      };
      setVerification({
        kind: "verifying",
        message: "Verifying your payment with the payment provider...",
        canRetry: false,
      });

      try {
        const result = await verifyFunding(token, {
          transactionId,
          ...(valId ? { valId } : {}),
        });

        if (result.status === "SUCCESS") {
          clearStoredTransactionId();
          setVerification({
            kind: "success",
            message:
              "Payment verified successfully. Thank you for your contribution.",
            canRetry: false,
          });
          removeReturnParams();
        } else if (result.status === "FAILED") {
          clearStoredTransactionId();
          setVerification({
            kind: "failed",
            message: "Payment failed. No funds were added.",
            canRetry: false,
          });
          removeReturnParams();
        } else if (result.status === "CANCELED") {
          clearStoredTransactionId();
          setVerification({
            kind: "canceled",
            message: "Payment was canceled. No funds were added.",
            canRetry: false,
          });
          removeReturnParams();
        } else {
          setVerification({
            kind: "pending",
            message:
              "Payment is still pending verification. You can retry verification shortly.",
            canRetry: true,
          });
        }

        setRefreshKey((current) => current + 1);
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await logout().catch(() => undefined);
          router.replace("/login");
          return;
        }

        if (error instanceof ApiError && error.status === 404) {
          clearStoredTransactionId();
          lastVerificationRef.current = null;
          setVerification({
            kind: "missing",
            message:
              "We could not find a funding transaction for this payment. If you completed a payment, check your funding history shortly.",
            canRetry: false,
          });
          removeReturnParams();
          setRefreshKey((current) => current + 1);
          return;
        }

        if (error instanceof ApiError && error.status === 409) {
          clearStoredTransactionId();
          lastVerificationRef.current = null;
          setVerification({
            kind: "unavailable",
            message:
              "We could not verify this payment. Please check your funding history or contact support.",
            canRetry: false,
          });
          removeReturnParams();
          setRefreshKey((current) => current + 1);
          return;
        }

        if (
          error instanceof ApiError &&
          (error.status === 503 ||
            error.status === 0 ||
            error.code === "NETWORK_ERROR" ||
            error.status >= 500)
        ) {
          setVerification({
            kind: "unavailable",
            message:
              "Unable to verify your payment right now. Please try again shortly.",
            canRetry: true,
          });
          return;
        }

        setVerification({
          kind: "unavailable",
          message:
            "Unable to verify your payment right now. Please try again shortly.",
          canRetry: true,
        });
      } finally {
        verifyInFlightRef.current = false;
      }
    },
    [token, logout, router, removeReturnParams],
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    const hasReturnSignal = Boolean(statusParam || tranIdParam || valIdParam);
    if (!hasReturnSignal) {
      return;
    }

    const attemptKey = `${statusParam}|${tranIdParam}|${valIdParam}`;
    if (verificationAttemptedRef.current === attemptKey) {
      return;
    }
    verificationAttemptedRef.current = attemptKey;

    const transactionId = tranIdParam || readStoredTransactionId() || "";
    void runVerification(transactionId, valIdParam || undefined);
  }, [token, statusParam, tranIdParam, valIdParam, runVerification]);

  const closeGiveModal = useCallback(() => {
    if (initRef.current) {
      return;
    }
    setGiveModalOpen(false);
    setInitError(null);
  }, []);

  function openGiveModal() {
    setInitError(null);
    setVerification(null);
    setGiveModalOpen(true);
  }

  async function handleCreateFunding(values: ValidatedFundingInput) {
    if (!token || initRef.current) {
      return;
    }

    initRef.current = true;
    setInitializing(true);
    setInitError(null);
    let keepLoading = false;

    try {
      const result = await createFunding(token, values);
      const paymentUrl = getSafeHttpsPaymentUrl(result.paymentUrl);
      if (!paymentUrl) {
        setInitError("Unable to start a secure payment. Please try again.");
        return;
      }

      storeTransactionId(result.funding.transactionId);
      keepLoading = true;
      try {
        window.location.assign(paymentUrl);
      } catch {
        keepLoading = false;
        setInitError("Unable to open the payment page. Please try again.");
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        await logout().catch(() => undefined);
        router.replace("/login");
        return;
      }
      setInitError(getCreateFundingError(error));
    } finally {
      initRef.current = false;
      if (!keepLoading) {
        setInitializing(false);
      }
    }
  }

  function handleRetryVerification() {
    const context = lastVerificationRef.current;
    if (!context || verifyInFlightRef.current) {
      return;
    }
    void runVerification(context.transactionId, context.valId);
  }

  if (authLoading || !session) {
    return (
      <main>
        <div
          role="status"
          className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">
            Loading funding...
          </p>
        </div>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil(meta.total / PAGE_SIZE));
  const canGoPrevious = !listLoading && page > 1;
  const canGoNext = !listLoading && page < totalPages;
  const canRetryVerification = verification?.canRetry === true;

  return (
    <main className="mx-auto w-full max-w-7xl">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Organization Support
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Funding
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Support the organization&apos;s blood donation mission and review
            verified contributions from the community.
          </p>
        </div>
        <button
          type="button"
          onClick={openGiveModal}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Give Fund
        </button>
      </header>

      {verification ? (
        <div
          role={
            verification.kind === "failed" || verification.kind === "canceled"
              ? "alert"
              : "status"
          }
          className={`mt-5 flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm font-medium sm:flex-row sm:items-center sm:justify-between ${getVerificationTone(verification.kind)}`}
        >
          <p>{verification.message}</p>
          {canRetryVerification ? (
            <button
              type="button"
              onClick={handleRetryVerification}
              disabled={verification.kind === "verifying"}
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg border border-current bg-white/60 px-3 py-1.5 text-xs font-semibold hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Retry verification
            </button>
          ) : null}
        </div>
      ) : null}

      <section className="mt-8 max-w-sm" aria-label="Total funds summary">
        {summaryLoading ? (
          <div
            role="status"
            aria-label="Loading total funds"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-full">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                <div className="mt-3 h-8 w-36 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
              </div>
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />
            </div>
          </div>
        ) : summaryError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-semibold text-slate-900">Total Funds</p>
            <p className="mt-1 text-sm leading-6 text-red-700">
              {summaryError}
            </p>
            <button
              type="button"
              onClick={() => {
                setSummaryLoading(true);
                setSummaryError(null);
                setSummaryRetryKey((current) => current + 1);
              }}
              className="mt-3 inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Try again
            </button>
          </div>
        ) : (
          <DashboardStatCard
            title="Total Funds"
            value={formatCurrencyBDT(totalFunding ?? 0)}
            icon={<span aria-hidden="true">৳</span>}
            iconClassName="bg-[#B7E36A] text-[#101E32]"
          />
        )}
      </section>

      <section className="mt-8" aria-labelledby="funding-history-heading">
        <div className="mb-4">
          <h2
            id="funding-history-heading"
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            Funding History
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Verified successful contributions from the community.
          </p>
        </div>

        {listLoading ? (
          <div
            role="status"
            aria-label="Loading funding history"
            aria-busy="true"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <span className="sr-only">Loading funding history...</span>
            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  aria-hidden="true"
                  className="grid grid-cols-1 gap-3 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 sm:grid-cols-3"
                >
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
                </div>
              ))}
            </div>
          </div>
        ) : listError ? (
          <section
            role="alert"
            className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Unable to load funding history
            </h2>
            <p className="mt-2 text-sm leading-6 text-red-700">{listError}</p>
            <button
              type="button"
              onClick={() => {
                setListLoading(true);
                setListError(null);
                setRetryKey((current) => current + 1);
              }}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              Try again
            </button>
          </section>
        ) : records.length === 0 ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              No funding records yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Verified successful contributions will appear here. Use Give Fund
              to make the first contribution.
            </p>
          </section>
        ) : (
          <>
            <FundingTable records={records} />
            <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-slate-600">
                Page {page} of {totalPages} · {meta.total} successful
                contribution{meta.total === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canGoPrevious}
                  onClick={() => {
                    setListLoading(true);
                    setListError(null);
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
                    setListLoading(true);
                    setListError(null);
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

      {giveModalOpen ? (
        <GiveFundModal
          loading={initializing}
          error={initError}
          onCancel={closeGiveModal}
          onSubmit={(values) => void handleCreateFunding(values)}
        />
      ) : null}
    </main>
  );
}
