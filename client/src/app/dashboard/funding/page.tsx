import type { Metadata } from "next";
import { Suspense } from "react";
import FundingPage from "../../../components/funding/funding-page";

export const metadata: Metadata = {
  title: "Funding | Blood Donation",
  description: "Review verified contributions and support the organization.",
};

export default function FundingRoutePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl">
          <div
            role="status"
            className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-600">
              Loading funding...
            </p>
          </div>
        </main>
      }
    >
      <FundingPage />
    </Suspense>
  );
}
