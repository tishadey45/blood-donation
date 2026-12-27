"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ApiError,
  getDashboardStats,
  type AuthSession,
  type DashboardStats,
} from "../../lib/api";
import {
  buildAdminDashboardCards,
  getAdminWelcomeName,
  type AdminDashboardCardConfig,
} from "../../lib/admin-dashboard";
import { formatCurrencyBDT } from "../../lib/format";
import DashboardStatCard from "./stat-card";

function getStatsError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Unable to load dashboard statistics. Please try again.";
  }
  if (error.status === 401 || error.status === 403) {
    return "Your session is no longer valid. Please sign in again.";
  }
  if (error.status === 0 || error.code === "NETWORK_ERROR") {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (error.status >= 500) {
    return "Unable to load dashboard statistics right now. Please try again later.";
  }
  return "Unable to load dashboard statistics. Please try again.";
}

function CardIcon({ cardKey }: { cardKey: AdminDashboardCardConfig["key"] }): ReactNode {
  if (cardKey === "donors") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  if (cardKey === "funding") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
        <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
        <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z" />
    </svg>
  );
}

const CARD_ICON_CLASSES: Record<AdminDashboardCardConfig["key"], string> = {
  donors: "bg-[#276EF1] text-white",
  funding: "bg-[#B7E36A] text-[#101E32]",
  requests: "bg-[#F5F0E5] text-[#101E32] ring-1 ring-[#101E32]/10",
};

export default function AdminDashboardHome({ session }: { session: AuthSession }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const adminName = getAdminWelcomeName(session.user.name);
  const isVolunteer = session.user.role === "VOLUNTEER";

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const data = await getDashboardStats(session.token);
        if (!active) {
          return;
        }
        setStats(data);
        setErrorMessage(null);
        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }
        setErrorMessage(getStatsError(error));
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [session.token, retryKey]);

  const cards = stats ? buildAdminDashboardCards(stats, formatCurrencyBDT) : [];

  return (
    <main className="space-y-8">
      <header className="overflow-hidden rounded-2xl border border-slate-200/70 bg-[#F5F7FA] p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#276EF1]">
              {isVolunteer ? "Volunteer Dashboard" : "Admin Dashboard"}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#101E32] sm:text-3xl">
              Welcome back, {adminName}!
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {isVolunteer
                ? "View platform statistics and help update donation request statuses."
                : "Overview of registered donors, successful funding, and blood donation requests across the platform."}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#B7E36A] text-[#101E32] shadow-sm"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-7 w-7"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
        </div>
      </header>

      {loading ? (
        <section
          role="status"
          aria-label="Loading dashboard statistics"
          aria-busy="true"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <span className="sr-only">Loading dashboard statistics...</span>
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              aria-hidden="true"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-full">
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                  <div className="mt-4 h-8 w-32 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
                </div>
                <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </section>
      ) : errorMessage ? (
        <section
          role="alert"
          className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 className="text-lg font-bold tracking-tight text-[#101E32]">
            Unable to load dashboard statistics
          </h2>
          <p className="mt-2 text-sm leading-6 text-red-700">{errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setErrorMessage(null);
              setRetryKey((current) => current + 1);
            }}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-[#276EF1] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1f5bd0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#276EF1] focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Try again
          </button>
        </section>
      ) : stats ? (
        <section
          aria-label="Admin dashboard statistics"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {cards.map((card) => (
            <DashboardStatCard
              key={card.key}
              title={card.title}
              value={card.value}
              icon={<CardIcon cardKey={card.key} />}
              iconClassName={CARD_ICON_CLASSES[card.key]}
            />
          ))}
        </section>
      ) : null}
    </main>
  );
}
