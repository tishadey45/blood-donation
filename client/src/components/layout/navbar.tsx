"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

export interface NavbarUser {
  name?: string | null;
  email?: string | null;
  avatar?: string | null;
}

export interface NavbarProps {
  user?: NavbarUser | null;
  loading?: boolean;
  onLogout?: () => void | Promise<void>;
}

const NAV_LINKS = {
  donationRequests: "/donation-requests",
  funding: "/dashboard/funding",
  login: "/login",
  dashboard: "/dashboard",
} as const;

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

function getSafeAvatarUrl(avatar?: string | null): string | null {
  if (!avatar || !/^https?:\/\//i.test(avatar)) {
    return null;
  }

  return avatar;
}

function AccountMenu({
  user,
  onLogout,
  compact = false,
}: {
  user: NavbarUser;
  onLogout?: () => void | Promise<void>;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const displayName = user.name?.trim() || user.email?.trim() || "Account";
  const avatarUrl = getSafeAvatarUrl(user.avatar);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleMouseDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);
    setLogoutError(null);

    try {
      if (onLogout) {
        await onLogout();
      }
      setOpen(false);
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out right now. Please try again.",
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className={
          compact
            ? "inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            : "inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        }
        aria-label={`Open account menu for ${displayName}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-slate-900 bg-cover bg-center text-xs font-bold text-white"
          style={
            avatarUrl
              ? { backgroundImage: `url(${JSON.stringify(avatarUrl)})` }
              : undefined
          }
        >
          {avatarUrl ? null : getInitials(user.name, user.email)}
        </span>
        {!compact ? (
          <span
            aria-hidden="true"
            className="h-2 w-2 rotate-45 border-b-2 border-r-2 border-slate-500"
          />
        ) : null}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Account menu"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <Link
            href={NAV_LINKS.dashboard}
            role="menuitem"
            className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            onClick={() => setOpen(false)}
          >
            Dashboard
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={loggingOut}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => void handleLogout()}
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
          {logoutError ? (
            <p
              role="alert"
              className="mt-1 rounded-lg bg-red-50 px-3 py-2 text-xs leading-5 text-red-700"
            >
              {logoutError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function Navbar({
  user = null,
  loading = false,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isLoggedIn = Boolean(user);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 sm:gap-3"
          aria-label="Blood Donation home"
          onClick={closeMobileMenu}
        >
          <svg
            viewBox="0 0 48 48"
            className="h-9 w-9 shrink-0 drop-shadow-sm sm:h-10 sm:w-10"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient
                id="blood-donation-logo-gradient"
                x1="9"
                y1="6"
                x2="39"
                y2="43"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#D11A2A" />
                <stop offset="1" stopColor="#8E0F1D" />
              </linearGradient>
            </defs>
            <path
              d="M24 44.5C21.6 41.4 7.2 30.2 7.2 18.4C7.2 11.6 12.4 6.5 18.7 6.5C21.7 6.5 23.5 8.1 24 9.4C24.5 8.1 26.3 6.5 29.3 6.5C35.6 6.5 40.8 11.6 40.8 18.4C40.8 30.2 26.4 41.4 24 44.5Z"
              fill="url(#blood-donation-logo-gradient)"
            />
            <path
              d="M24 36.8C21.8 34.1 15.4 27.8 15.4 20.9C15.4 17.5 18 14.9 21.2 14.9C22.8 14.9 23.7 15.8 24 16.7C24.3 15.8 25.2 14.9 26.8 14.9C30 14.9 32.6 17.5 32.6 20.9C32.6 27.8 26.2 34.1 24 36.8Z"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
            <path
              d="M24 29.8C22.8 28.1 19.5 24.8 19.5 21.5C19.5 19.6 21 18.1 22.9 18.1C23.5 18.1 23.8 18.4 24 18.9C24.2 18.4 24.5 18.1 25.1 18.1C27 18.1 28.5 19.6 28.5 21.5C28.5 24.8 25.2 28.1 24 29.8Z"
              fill="url(#blood-donation-logo-gradient)"
              fillOpacity="0.95"
            />
          </svg>
          <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            Blood <span className="font-semibold text-red-700">Donation</span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 md:flex"
        >
          <Link
            href={NAV_LINKS.donationRequests}
            className="text-sm font-semibold text-slate-700 transition-colors hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
          >
            Donation Requests
          </Link>

          {loading ? (
            <span
              role="status"
              aria-label="Checking your session"
              className="inline-flex h-9 w-24 items-center justify-center rounded-lg bg-slate-100"
            >
              <span
                aria-hidden="true"
                className="h-3 w-12 animate-pulse rounded bg-slate-200 motion-reduce:animate-none"
              />
            </span>
          ) : isLoggedIn && user ? (
            <>
              <Link
                href={NAV_LINKS.funding}
                className="text-sm font-semibold text-slate-700 transition-colors hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
              >
                Funding
              </Link>

              <AccountMenu user={user} onLogout={onLogout} />
            </>
          ) : (
            <Link
              href={NAV_LINKS.login}
              className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Login
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-1 md:hidden">
          {!loading && isLoggedIn && user ? (
            <AccountMenu user={user} onLogout={onLogout} compact />
          ) : null}
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-900 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            aria-label={
              mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <span aria-hidden="true" className="relative block h-5 w-5">
              <span
                className={`absolute left-0 top-1 block h-0.5 w-5 bg-current ${
                  mobileMenuOpen ? "translate-y-1.5 rotate-45" : ""
                }`}
              />
              <span
                className={`absolute left-0 top-2.5 block h-0.5 w-5 bg-current ${
                  mobileMenuOpen ? "opacity-0" : ""
                }`}
              />
              <span
                className={`absolute left-0 top-4 block h-0.5 w-5 bg-current ${
                  mobileMenuOpen ? "-translate-y-1.5 -rotate-45" : ""
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6 md:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            <Link
              href={NAV_LINKS.donationRequests}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              onClick={closeMobileMenu}
            >
              Donation Requests
            </Link>

            {loading ? (
              <div
                role="status"
                aria-label="Checking your session"
                className="mx-3 my-2 flex h-9 items-center rounded-lg bg-slate-100 px-3"
              >
                <span
                  aria-hidden="true"
                  className="h-3 w-24 animate-pulse rounded bg-slate-200 motion-reduce:animate-none"
                />
              </div>
            ) : isLoggedIn && user ? (
              <>
                <Link
                  href={NAV_LINKS.funding}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  onClick={closeMobileMenu}
                >
                  Funding
                </Link>
                <Link
                  href={NAV_LINKS.dashboard}
                  className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  onClick={closeMobileMenu}
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <Link
                href={NAV_LINKS.login}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                onClick={closeMobileMenu}
              >
                Login
              </Link>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
