import type { Metadata } from "next";
import { Suspense } from "react";
import MyDonationRequests from "../../../components/donation-requests/my-donation-requests";

export const metadata: Metadata = {
  title: "All Blood Donation Requests | Blood Donation",
  description: "View and manage donation requests from all users.",
};

export default function AllBloodDonationRequestsPage() {
  return (
    <Suspense
      fallback={
        <main>
          <div
            role="status"
            className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-600">
              Loading donation requests...
            </p>
          </div>
        </main>
      }
    >
      <MyDonationRequests mode="shared" />
    </Suspense>
  );
}
