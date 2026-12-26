"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DashboardStatCard from "../../components/dashboard/stat-card";
import {
  ApiError,
  getAuthSession,
  getDashboardStats,
  type DashboardStats,
} from "../../lib/api";

type DashboardState =
  | "loading"
  | "unauthenticated"
  | "unauthorized"
  | "donor"
  | "error"
  | "success";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>("loading");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    setErrorMessage("");
    try {
      const session = await getAuthSession();
      if (!session) {
        setState("unauthenticated");
        return;
      }

      if (session.user.status !== "ACTIVE") {
        setState("unauthorized");
        return;
      }

      setUserName(session.user.name);
      setUserEmail(session.user.email);

      if (session.user.role === "DONOR") {
        setState("donor");
        return;
      }

      if (session.user.role !== "ADMIN" && session.user.role !== "VOLUNTEER") {
        setState("unauthorized");
        return;
      }

      const data = await getDashboardStats(session.token);
      setStats(data);
      setState("success");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setState("unauthenticated");
        return;
      }
      if (error instanceof ApiError && error.status === 403) {
        setState("unauthorized");
        return;
      }
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load dashboard statistics.",
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const session = await getAuthSession();
        if (!active) {
          return;
        }
        if (!session) {
          setState("unauthenticated");
          return;
        }
        if (session.user.status !== "ACTIVE") {
          setState("unauthorized");
          return;
        }
        setUserName(session.user.name);
        setUserEmail(session.user.email);
        if (session.user.role === "DONOR") {
          setState("donor");
          return;
        }
        if (session.user.role !== "ADMIN" && session.user.role !== "VOLUNTEER") {
          setState("unauthorized");
          return;
        }
        const data = await getDashboardStats(session.token);
        if (!active) {
          return;
        }
        setStats(data);
        setState("success");
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setState("unauthenticated");
          return;
        }
        if (error instanceof ApiError && error.status === 403) {
          setState("unauthorized");
          return;
        }
        setErrorMessage(
          error instanceof Error ? error.message : "Unable to load dashboard statistics.",
        );
        setState("error");
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, []);

  if (state === "loading") {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-sm text-slate-600" role="status">
          Loading dashboard...
        </p>
      </main>
    );
  }

  if (state === "unauthenticated") {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please sign in to access the dashboard.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Go to login
          </Link>
        </section>
      </main>
    );
  }

  if (state === "unauthorized") {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600" role="alert">
            You do not have permission to view the Admin/Volunteer dashboard.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex text-sm font-semibold text-red-700 hover:text-red-800"
          >
            Return to home
          </Link>
        </section>
      </main>
    );
  }

  if (state === "donor") {
    return (
      <main>
        <header>
          <p className="text-sm font-semibold uppercase tracking-wide text-red-700">
            Donor Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Welcome{userName ? `, ${userName}` : ""}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your donor account is active and ready.
          </p>
        </header>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Your donor account
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Name
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">
                {userName || "Not available"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Email
              </dt>
              <dd className="mt-1 break-all text-sm font-medium text-slate-900">
                {userEmail || "Not available"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Role
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">DONOR</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Status
              </dt>
              <dd className="mt-1 text-sm font-medium text-emerald-700">ACTIVE</dd>
            </div>
          </dl>
          <p className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
            Donation request tools and your donor profile will appear here as
            those dashboard pages are added.
          </p>
        </section>
      </main>
    );
  }

  if (state === "error" || !stats) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 text-sm text-red-700" role="alert">
            {errorMessage || "Unable to load dashboard statistics."}
          </p>
          <button
            type="button"
            onClick={() => {
              setState("loading");
              setStats(null);
              setErrorMessage("");
              void loadDashboard();
            }}
            className="mt-4 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  const hasAnyData =
    stats.totalDonors > 0 ||
    stats.totalFunding > 0 ||
    stats.totalBloodDonationRequests > 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-red-700">
          Admin / Volunteer Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Welcome{userName ? `, ${userName}` : ""}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Overview of donors, funding, and blood donation requests.
        </p>
      </header>

      <section
        aria-label="Dashboard statistics"
        className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <DashboardStatCard
          title="Total Donors"
          value={new Intl.NumberFormat("en-US").format(stats.totalDonors)}
          icon="D"
          iconClassName="bg-red-50 text-red-700"
        />
        <DashboardStatCard
          title="Total Funding"
          value={formatCurrency(stats.totalFunding)}
          icon="৳"
          iconClassName="bg-emerald-50 text-emerald-700"
        />
        <DashboardStatCard
          title="Total Blood Donation Requests"
          value={new Intl.NumberFormat("en-US").format(stats.totalBloodDonationRequests)}
          icon="#"
          iconClassName="bg-slate-100 text-slate-700"
        />
      </section>

      {!hasAnyData ? (
        <p className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          No dashboard statistics have been recorded yet.
        </p>
      ) : null}
    </main>
  );
}
