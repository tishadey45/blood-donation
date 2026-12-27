import type { Metadata } from "next";
import { Suspense } from "react";
import DonorSearchPage from "../../components/donors/donor-search-page";

export const metadata: Metadata = {
  title: "Search Donors | Blood Donation",
  description: "Search active blood donors by blood group, district, and upazila.",
};

export default function SearchRoutePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <p role="status" className="text-sm font-medium text-slate-600">
            Loading donor search...
          </p>
        </main>
      }
    >
      <DonorSearchPage />
    </Suspense>
  );
}
