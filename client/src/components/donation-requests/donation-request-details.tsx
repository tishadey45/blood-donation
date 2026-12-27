"use client";

import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ApiError,
  confirmDonationRequest,
  getDonationRequest,
  type DonationRequest,
} from "../../lib/api";
import { buildLoginHref } from "../../lib/auth-redirect";
import { canConfirmDonationRequest } from "../../lib/donation-request-permissions";
import { formatDate, formatTime } from "../../lib/format";
import { useAuth } from "../auth/auth-provider";
import DonateRequestModal from "./donate-request-modal";
import StatusBadge from "./status-badge";

export default function DonationRequestDetails() {
  const params = useParams();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { session, loading: authLoading, logout } = useAuth();
  const rawId = params?.id;
  const requestId = Array.isArray(rawId) ? rawId[0] : rawId;
  const returnPath =
    pathname ??
    (requestId ? `/donation-requests/${encodeURIComponent(requestId)}` : null);
  const loginHref = buildLoginHref(returnPath);
  const showUpdated = searchParams.get("updated") === "1";
  const showCreated = searchParams.get("created") === "1";
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [donateModalOpen, setDonateModalOpen] = useState(false);
  const [confirmingDonation, setConfirmingDonation] = useState(false);
  const [donateError, setDonateError] = useState<string | null>(null);
  const [donateFeedback, setDonateFeedback] = useState<{
    tone: "success" | "info";
    message: string;
  } | null>(null);
  const confirmingRef = useRef(false);

  useEffect(() => {
    if (!session || !requestId) {
      return;
    }

    let active = true;

    async function initialize() {
      try {
        const found = await getDonationRequest(session!.token, requestId!);
        if (!active) {
          return;
        }
        setRequest(found);
        setErrorMessage(null);
        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await logout().catch(() => undefined);
          if (!active) {
            return;
          }
          router.replace(loginHref);
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setErrorMessage("Donation request not found.");
        } else if (error instanceof ApiError && error.status === 0) {
          setErrorMessage(
            "Unable to reach the server. Please check your connection and try again.",
          );
        } else {
          setErrorMessage("Unable to load the donation request. Please try again.");
        }
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [session, requestId, logout, router, retryKey, loginHref]);

  useEffect(() => {
    if (!authLoading && !session) {
      router.replace(loginHref);
    }
  }, [authLoading, session, router, loginHref]);

  if (authLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <p role="status" className="text-sm font-medium text-slate-600">
          Loading donation request...
        </p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <p role="status" className="text-sm font-medium text-slate-600">
          Redirecting to login...
        </p>
      </main>
    );
  }

  const backHref =
    session.user.role === "DONOR"
      ? "/dashboard/my-donation-requests"
      : session.user.role === "ADMIN" || session.user.role === "VOLUNTEER"
        ? "/dashboard/all-blood-donation-request"
        : "/dashboard";
  const backLabel =
    session.user.role === "DONOR"
      ? "Back to My Donation Requests"
      : session.user.role === "ADMIN" || session.user.role === "VOLUNTEER"
        ? "Back to All Blood Donation Requests"
        : "Back to Dashboard";

  function closeDonateModal() {
    if (confirmingRef.current) {
      return;
    }
    setDonateModalOpen(false);
    setDonateError(null);
  }

  async function handleConfirmDonation() {
    if (!session || !request || confirmingRef.current) {
      return;
    }

    confirmingRef.current = true;
    setConfirmingDonation(true);
    setDonateError(null);

    try {
      const updated = await confirmDonationRequest(session.token, request.id);
      setRequest(updated);
      setDonateModalOpen(false);
      setDonateFeedback({
        tone: "success",
        message: "Your donation has been confirmed. The request is now In Progress.",
      });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403) {
          await logout().catch(() => undefined);
          router.replace(loginHref);
          return;
        }

        if (error.status === 404) {
          setDonateModalOpen(false);
          setDonateError(null);
          setErrorMessage("Donation request not found.");
          return;
        }

        if (error.status === 400) {
          setDonateError("Please check the request details and try again.");
          return;
        }

        if (error.status === 409 || error.code === "INVALID_STATE_TRANSITION") {
          setDonateError(
            "This request can no longer be confirmed because another donor may have already confirmed it.",
          );

          try {
            const latest = await getDonationRequest(session.token, request.id);
            setRequest(latest);

            if (latest.status !== "pending") {
              setDonateModalOpen(false);
              setDonateError(null);
              setDonateFeedback({
                tone: "info",
                message:
                  "This request is no longer pending. Another donor may have already confirmed it.",
              });
            }
          } catch (refreshError) {
            if (
              refreshError instanceof ApiError &&
              (refreshError.status === 401 || refreshError.status === 403)
            ) {
              await logout().catch(() => undefined);
              router.replace(loginHref);
              return;
            }
            if (refreshError instanceof ApiError && refreshError.status === 404) {
              setDonateModalOpen(false);
              setDonateError(null);
              setErrorMessage("Donation request not found.");
            }
          }
          return;
        }

        if (error.status === 0 || error.code === "NETWORK_ERROR") {
          setDonateError(
            "Unable to reach the server. Please check your connection and try again.",
          );
          return;
        }

        if (error.status >= 500) {
          setDonateError(
            "Unable to confirm your donation right now. Please try again later.",
          );
          return;
        }
      }

      setDonateError("Unable to confirm your donation. Please try again.");
    } finally {
      confirmingRef.current = false;
      setConfirmingDonation(false);
    }
  }

  if (!requestId || loading || errorMessage || !request) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href={backHref}
          className="inline-flex text-sm font-semibold text-red-700 hover:text-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        >
          ← {backLabel}
        </Link>

        {!requestId || errorMessage ? (
          <section
            role="alert"
            className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Unable to load donation request
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {!requestId
                ? "Donation request not found."
                : errorMessage || "Donation request not found."}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              {requestId ? (
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setErrorMessage(null);
                    setRetryKey((current) => current + 1);
                  }}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
                >
                  Try again
                </button>
              ) : null}
              <Link
                href={backHref}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
              >
                {backLabel}
              </Link>
            </div>
          </section>
        ) : (
          <section
            role="status"
            className="mt-6 flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-600">
              Loading donation request...
            </p>
          </section>
        )}
      </main>
    );
  }

  const hasDonorInfo = Boolean(request.donatedByName || request.donatedByEmail);
  const hasRequesterInfo = Boolean(request.requesterName || request.requesterEmail);
  const canDonate = canConfirmDonationRequest(request, session.user);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={backHref}
        className="inline-flex text-sm font-semibold text-red-700 hover:text-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
      >
        ← {backLabel}
      </Link>

      {showUpdated || showCreated ? (
        <p
          role="status"
          className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {showCreated
            ? "Donation request created successfully."
            : "Donation request updated successfully."}
        </p>
      ) : null}

      {donateFeedback ? (
        <p
          role="status"
          className={`mt-5 rounded-lg border px-4 py-3 text-sm font-medium ${
            donateFeedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {donateFeedback.message}
        </p>
      ) : null}

      <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Donation Request Details
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {request.recipientName}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {request.recipientDistrict}, {request.recipientUpazila}
          </p>
        </div>
        <StatusBadge status={request.status} />
      </header>

      <div className="mt-8 space-y-6">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Request Information
          </h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Recipient Name
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {request.recipientName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Hospital Name
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {request.hospitalName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Recipient District
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {request.recipientDistrict}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Recipient Upazila
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {request.recipientUpazila}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Blood Group
              </dt>
              <dd className="mt-1">
                <span className="inline-flex rounded-md bg-red-50 px-2.5 py-1 text-sm font-bold text-red-700 ring-1 ring-inset ring-red-100">
                  {request.bloodGroup}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Donation Date &amp; Time
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {formatDate(request.donationDate)} at {formatTime(request.donationTime)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Full Address
              </dt>
              <dd className="mt-1 text-sm leading-6 text-slate-900">
                {request.fullAddress}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Request Message
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                {request.requestMessage}
              </dd>
            </div>
          </dl>
        </section>

        <div className="grid gap-6 sm:grid-cols-2">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Requester Information
            </h2>
            {hasRequesterInfo ? (
              <div className="mt-4 space-y-2 text-sm">
                {request.requesterName ? (
                  <p className="font-medium text-slate-900">
                    {request.requesterName}
                  </p>
                ) : null}
                {request.requesterEmail ? (
                  <p className="break-all text-slate-600">{request.requesterEmail}</p>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Not available</p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Assigned Donor Information
            </h2>
            {hasDonorInfo ? (
              <div className="mt-4 space-y-2 text-sm">
                {request.donatedByName ? (
                  <p className="font-medium text-slate-900">{request.donatedByName}</p>
                ) : null}
                {request.donatedByEmail ? (
                  <p className="break-all text-slate-600">{request.donatedByEmail}</p>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No donor has been assigned yet.
              </p>
            )}
          </section>
        </div>

        {canDonate ? (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Want to donate?
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Confirm this request to let the requester know you are ready to
                  donate.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDonateError(null);
                  setDonateModalOpen(true);
                }}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
              >
                Donate
              </button>
            </div>
          </section>
        ) : null}
      </div>

      {donateModalOpen ? (
        <DonateRequestModal
          request={request}
          donorName={session.user.name}
          donorEmail={session.user.email}
          loading={confirmingDonation}
          error={donateError}
          onCancel={closeDonateModal}
          onConfirm={() => void handleConfirmDonation()}
        />
      ) : null}
    </main>
  );
}
