"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AdminDashboardHome from "../../components/dashboard/admin-dashboard-home";
import DonorDashboardHome from "../../components/dashboard/donor-dashboard-home";
import { ApiError, getAuthSession, type AuthSession } from "../../lib/api";
import { resolveDashboardView } from "../../lib/dashboard-role";

type DashboardState =
  | "loading"
  | "unauthenticated"
  | "unauthorized"
  | "admin"
  | "donor"
  | "error";

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>("loading");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const nextSession = await getAuthSession();
        if (!active) {
          return;
        }
        if (!nextSession) {
          setState("unauthenticated");
          return;
        }

        const view = resolveDashboardView(
          nextSession.user.role,
          nextSession.user.status,
        );
        if (view === "unauthorized") {
          setState("unauthorized");
          return;
        }

        setSession(nextSession);
        if (view === "donor") {
          setState("donor");
          return;
        }

        setState("admin");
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
          error instanceof Error ? error.message : "Unable to load dashboard.",
        );
        setState("error");
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [retryKey]);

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
            You do not have permission to view this dashboard.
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

  if (state === "error") {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-2 text-sm text-red-700" role="alert">
            {errorMessage || "Unable to load dashboard."}
          </p>
          <button
            type="button"
            onClick={() => {
              setState("loading");
              setErrorMessage("");
              setRetryKey((current) => current + 1);
            }}
            className="mt-4 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (state === "donor") {
    if (!session) {
      return (
        <main>
          <p role="status" className="text-sm text-slate-600">
            Loading donor dashboard...
          </p>
        </main>
      );
    }

    return <DonorDashboardHome session={session} />;
  }

  if (!session) {
    return (
      <main>
        <p role="status" className="text-sm text-slate-600">
          Loading dashboard...
        </p>
      </main>
    );
  }

  return <AdminDashboardHome session={session} />;
}
