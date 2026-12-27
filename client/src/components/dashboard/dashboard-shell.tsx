"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ApiError,
  getAuthSession,
  type AuthSession,
  type UserRole,
} from "../../lib/api";
import {
  getDashboardNavItems,
  isDashboardNavActive,
  type DashboardIcon,
} from "../../lib/dashboard-navigation";
import { useAuth } from "../auth/auth-provider";

type AccessState = "loading" | "ready" | "error";

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name ?? email ?? "?").trim();
  if (!source) {
    return "?";
  }

  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

function DashboardIconSvg({ icon }: { icon: DashboardIcon }) {
  if (icon === "home") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <path d="M9 22V12h6v10" />
      </svg>
    );
  }

  if (icon === "profile") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    );
  }

  if (icon === "users") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  if (icon === "requests") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h8" />
        <path d="M8 17h8" />
      </svg>
    );
  }

  if (icon === "create") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M8 12h8" />
        <path d="M12 8v8" />
      </svg>
    );
  }

  if (icon === "funding") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5 shrink-0"
      >
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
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
      className="h-5 w-5 shrink-0"
    >
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  );
}

function BrandMark() {
  return (
    <Link
      href="/dashboard"
      className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950"
      aria-label="Blood Donation dashboard"
    >
      <span
        aria-hidden="true"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5 text-rose-100"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 21s-6.5-4.35-9.33-7.72C.7 10.75 1.37 7.64 3.58 6.1a4.55 4.55 0 0 1 5.66.5L12 9.25l2.76-2.65a4.55 4.55 0 0 1 5.66-.5c2.21 1.54 2.88 4.65.91 7.18C18.5 16.65 12 21 12 21Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 12h2.2l1.1-2.2 1.7 4.4 1.1-2.2H16"
          />
        </svg>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-white">
        Blood <span className="font-semibold text-rose-200">Donation</span>
      </span>
    </Link>
  );
}

interface SidebarContentProps {
  session: AuthSession;
  pathname: string;
  onNavigate?: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string | null;
  closeButton?: ReactNode;
}

function SidebarContent({
  session,
  pathname,
  onNavigate,
  onLogout,
  loggingOut,
  logoutError,
  closeButton,
}: SidebarContentProps) {
  const { user } = session;
  const navItems = getDashboardNavItems(user.role as UserRole);

  return (
    <div className="flex h-full flex-col bg-linear-to-b from-red-950 via-rose-950 to-slate-950 text-rose-50">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-5">
        <BrandMark />
        {closeButton}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="px-3 text-xs font-semibold uppercase tracking-[0.16em] text-rose-200/70">
          Dashboard
        </p>
        <nav aria-label="Dashboard navigation" className="mt-3 space-y-1">
          {navItems.map((item) => {
            const active = isDashboardNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950 motion-reduce:transition-none ${
                  active
                    ? "bg-white/10 text-white ring-1 ring-white/15"
                    : "text-rose-100 hover:bg-white/5 hover:text-white"
                }`}
              >
                <DashboardIconSvg icon={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 border-t border-white/10 pt-4">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-100 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950 motion-reduce:transition-none"
          >
            <DashboardIconSvg icon="home" />
            Back to Home
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-200/15 text-sm font-bold text-rose-50 ring-1 ring-white/15"
            >
              {getInitials(user.name, user.email)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user.name || "User"}
              </p>
              <p className="truncate text-xs text-rose-100/80">{user.email}</p>
            </div>
          </div>
          <p className="mt-3 inline-flex rounded-full bg-red-500/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-rose-50 ring-1 ring-red-300/20">
            {user.role}
          </p>
        </div>

        {logoutError ? (
          <p role="alert" className="mt-3 text-xs leading-5 text-rose-200">
            {logoutError}
          </p>
        ) : null}

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-rose-200/25 bg-white/5 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" x2="9" y1="12" y2="12" />
          </svg>
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </div>
  );
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/dashboard";
  const { logout } = useAuth();
  const [state, setState] = useState<AccessState>("loading");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const result = await getAuthSession();
        if (!active) {
          return;
        }
        if (!result) {
          setSession(null);
          router.replace("/login");
          return;
        }

        if (result.user.status !== "ACTIVE") {
          await logout().catch(() => undefined);
          if (!active) {
            return;
          }
          setSession(null);
          router.replace("/login");
          return;
        }

        setSession(result);
        setState("ready");
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setSession(null);
          router.replace("/login");
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to verify your session. Please try again.",
        );
        setState("error");
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [router, retryKey, logout]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);
    setLogoutError(null);

    try {
      await logout();
      setSession(null);
      setMobileMenuOpen(false);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out right now. Please try again.",
      );
      setLoggingOut(false);
    }
  }

  if (state === "loading") {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-slate-100 px-4">
        <p role="status" className="text-sm font-medium text-slate-600">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (state === "error" || !session) {
    if (!session) {
      return (
        <div className="flex min-h-screen flex-1 items-center justify-center bg-slate-100 px-4">
          <p role="status" className="text-sm font-medium text-slate-600">
            Redirecting to login...
          </p>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen flex-1 items-center justify-center bg-slate-100 px-4 py-10">
        <section className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Unable to load dashboard
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-red-700">
            {errorMessage || "Unable to verify your session. Please try again."}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setState("loading");
                setErrorMessage("");
                setRetryKey((current) => current + 1);
              }}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Try again
            </button>
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Go to Login
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">
        <SidebarContent
          session={session}
          pathname={pathname}
          onLogout={() => void handleLogout()}
          loggingOut={loggingOut}
          logoutError={logoutError}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open dashboard navigation"
            aria-expanded={mobileMenuOpen}
            aria-controls="dashboard-mobile-sidebar"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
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
              <line x1="4" x2="20" y1="6" y2="6" />
              <line x1="4" x2="20" y1="12" y2="12" />
              <line x1="4" x2="20" y1="18" y2="18" />
            </svg>
          </button>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg text-sm font-extrabold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700 ring-1 ring-red-100"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21s-6.5-4.35-9.33-7.72C.7 10.75 1.37 7.64 3.58 6.1a4.55 4.55 0 0 1 5.66.5L12 9.25l2.76-2.65a4.55 4.55 0 0 1 5.66-.5c2.21 1.54 2.88 4.65.91 7.18C18.5 16.65 12 21 12 21Z"
                />
              </svg>
            </span>
            Blood Donation
          </Link>

          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-xs font-bold text-red-700 ring-1 ring-red-100"
          >
            {getInitials(session.user.name, session.user.email)}
          </span>
        </header>

        <div className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </div>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close dashboard navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/60"
          />
          <aside
            id="dashboard-mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl"
          >
            <SidebarContent
              session={session}
              pathname={pathname}
              onNavigate={() => setMobileMenuOpen(false)}
              onLogout={() => void handleLogout()}
              loggingOut={loggingOut}
              logoutError={logoutError}
              closeButton={
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label="Close dashboard navigation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rose-100 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 motion-reduce:transition-none"
                >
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
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              }
            />
          </aside>
        </div>
      ) : null}
    </div>
  );
}
