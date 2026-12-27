import type { Metadata } from "next";
import { Suspense } from "react";
import PublicDonationRequests from "../../components/donation-requests/public-donation-requests";

export const metadata: Metadata = {
  title: "Blood Donation Requests | Blood Donation",
  description: "Browse pending blood donation requests from the community.",
};

export default function PublicDonationRequestsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <p role="status" className="text-sm font-medium text-slate-600">
            Loading donation requests...
          </p>
        </main>
      }
    >
      <PublicDonationRequests />
    </Suspense>
  );
}
