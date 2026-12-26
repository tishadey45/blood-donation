import { Suspense } from "react";
import DonationRequestDetails from "../../../components/donation-requests/donation-request-details";

export default function DonationRequestDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <p role="status" className="text-sm font-medium text-slate-600">
            Loading donation request...
          </p>
        </main>
      }
    >
      <DonationRequestDetails />
    </Suspense>
  );
}
