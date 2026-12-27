"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ApiError,
  getDonationRequest,
  updateDonationRequest,
  type AuthSession,
  type DonationRequest,
  type UpdateDonationRequestInput,
} from "../../lib/api";
import {
  type DonationRequestErrors,
  type DonationRequestField,
} from "../../lib/donation-request-validation";
import { canEditOrDeleteDonationRequest } from "../../lib/donation-request-permissions";
import { useAuth } from "../auth/auth-provider";
import DonationRequestForm from "./donation-request-form";

const REQUEST_FIELDS: DonationRequestField[] = [
  "recipientName",
  "recipientDistrict",
  "recipientUpazila",
  "hospitalName",
  "fullAddress",
  "bloodGroup",
  "donationDate",
  "donationTime",
  "requestMessage",
];

interface EditDonationRequestProps {
  session: AuthSession;
  requestId: string;
}

export default function EditDonationRequest({
  session,
  requestId,
}: EditDonationRequestProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const isAdmin = session.user.role === "ADMIN";
  const listHref = isAdmin
    ? "/dashboard/all-blood-donation-request"
    : "/dashboard/my-donation-requests";
  const listLabel = isAdmin
    ? "Back to All Blood Donation Requests"
    : "Back to My Donation Requests";
  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<DonationRequestErrors>({});

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const found = await getDonationRequest(session.token, requestId);
        if (!active) {
          return;
        }
        if (
          !canEditOrDeleteDonationRequest(found, {
            id: session.user.id,
            role: session.user.role,
          })
        ) {
          setRequest(null);
          setLoadError("Donation request not found.");
          setLoading(false);
          return;
        }
        setRequest(found);
        setLoadError(null);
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
          router.replace("/login");
          return;
        }

        if (error instanceof ApiError && error.status === 404) {
          setLoadError("Donation request not found.");
        } else if (error instanceof ApiError && error.status === 0) {
          setLoadError(
            "Unable to reach the server. Please check your connection and try again.",
          );
        } else {
          setLoadError("Unable to load the donation request. Please try again.");
        }
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [session.token, session.user.id, session.user.role, requestId, logout, router, retryKey]);

  async function handleUpdate(payload: UpdateDonationRequestInput) {
    if (saving) {
      return;
    }

    setSaving(true);
    setSaveError(null);
    setFieldErrors({});

    try {
      await updateDonationRequest(session.token, requestId, payload);
      router.replace(`${listHref}?updated=1`);
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        await logout().catch(() => undefined);
        router.replace("/login");
        return;
      }

      if (error instanceof ApiError && error.code === "VALIDATION_ERROR" && error.details.length > 0) {
        const errors: DonationRequestErrors = {};
        for (const detail of error.details) {
          if (REQUEST_FIELDS.includes(detail.field as DonationRequestField)) {
            errors[detail.field as DonationRequestField] = detail.issue;
          }
        }
        if (Object.keys(errors).length > 0) {
          setFieldErrors(errors);
          setSaveError("Please check the highlighted fields and try again.");
          return;
        }
      }

      if (error instanceof ApiError && error.status === 404) {
        setSaveError("Donation request not found or you no longer have access.");
      } else if (error instanceof ApiError && error.status === 409) {
        setSaveError("This donation request could not be updated. Please reload and try again.");
      } else if (error instanceof ApiError && error.status === 0) {
        setSaveError(
          "Unable to reach the server. Please check your connection and try again.",
        );
      } else if (error instanceof ApiError && error.status >= 500) {
        setSaveError(
          "Unable to update the donation request right now. Please try again later.",
        );
      } else {
        setSaveError("Unable to update the donation request. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main>
        <div
          role="status"
          className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">
            Loading donation request...
          </p>
        </div>
      </main>
    );
  }

  if (loadError || !request) {
    return (
      <main>
        <section
          role="alert"
          className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
        >
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Unable to load donation request
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {loadError || "Donation request not found."}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setLoadError(null);
                setRetryKey((current) => current + 1);
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              Try again
            </button>
            <Link
              href={listHref}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              {listLabel}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <div className="mb-6">
        <Link
          href={listHref}
          className="inline-flex text-sm font-semibold text-red-700 hover:text-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        >
          ← {listLabel}
        </Link>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
          Donor Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Edit Donation Request
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Update the details below and save your changes.
        </p>
      </div>

      <DonationRequestForm
        request={request}
        saving={saving}
        serverFieldErrors={fieldErrors}
        serverError={saveError}
        onSubmit={(payload) => void handleUpdate(payload)}
        cancelHref={listHref}
      />
    </main>
  );
}
