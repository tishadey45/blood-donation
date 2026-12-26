"use client";

import Link from "next/link";
import { useAuth } from "../../../components/auth/auth-provider";
import CreateDonationRequestForm from "../../../components/donation-requests/create-donation-request-form";
import { canCreateDonationRequest } from "../../../lib/donation-request-permissions";

export default function CreateDonationRequestPage() {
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

  if (!canCreateDonationRequest(session.user)) {
    return (
      <main>
        <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Donor access required
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Only active donor accounts can create donation requests.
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

  return (
    <main>
      <div className="mb-6">
        <Link
          href="/dashboard/my-donation-requests"
          className="inline-flex text-sm font-semibold text-red-700 hover:text-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        >
          ← Back to My Donation Requests
        </Link>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
          Donor Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Create Donation Request
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Share the recipient and hospital details so other donors can respond.
        </p>
      </div>

      <CreateDonationRequestForm session={session} />
    </main>
  );
}
