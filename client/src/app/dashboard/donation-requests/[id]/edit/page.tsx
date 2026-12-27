"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "../../../../../components/auth/auth-provider";
import EditDonationRequest from "../../../../../components/donation-requests/edit-donation-request";

export default function EditDonationRequestPage() {
  const params = useParams();
  const rawId = params?.id;
  const requestId = Array.isArray(rawId) ? rawId[0] : rawId;
  const { session, loading } = useAuth();

  if (loading || !session) {
    return (
      <main>
        <div
          role="status"
          className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">Loading...</p>
        </div>
      </main>
    );
  }

  const isAdmin = session.user.role === "ADMIN";
  const canEditRole =
    session.user.status === "ACTIVE" &&
    (session.user.role === "DONOR" || session.user.role === "ADMIN");
  const listHref = isAdmin
    ? "/dashboard/all-blood-donation-request"
    : "/dashboard/my-donation-requests";
  const listLabel = isAdmin
    ? "Back to All Blood Donation Requests"
    : "Back to My Donation Requests";

  if (!canEditRole) {
    return (
      <main>
        <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Edit access required
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Only active donor or admin accounts can edit donation requests.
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

  if (!requestId) {
    return (
      <main>
        <section className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Donation request not found
          </h1>
          <Link
            href={listHref}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {listLabel}
          </Link>
        </section>
      </main>
    );
  }

  return <EditDonationRequest session={session} requestId={requestId} />;
}
