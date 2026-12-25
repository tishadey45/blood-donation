import Link from "next/link";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Search Donors", href: "/search" },
  { label: "Donation Requests", href: "/donation-requests" },
] as const;

const accountLinks = [
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
  { label: "Dashboard", href: "/dashboard" },
] as const;

const linkClassName =
  "inline-flex w-fit items-center gap-2 rounded-sm text-sm text-rose-100 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950 motion-reduce:transition-none";

const COPYRIGHT_YEAR = 2026;

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-red-900/40 bg-gradient-to-br from-red-950 via-rose-950 to-slate-950 text-rose-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.9fr_0.9fr_1.1fr] lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950"
              aria-label="Blood Donation home"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-6 w-6 text-rose-100"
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
              <span className="text-xl font-extrabold tracking-tight text-white">
                Blood <span className="font-semibold text-rose-200">Donation</span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-7 text-rose-100/90">
              Connecting generous donors, volunteers, and patients so timely blood
              support is easier to find and share within every community.
            </p>
          </div>

          <nav aria-labelledby="footer-quick-links-heading">
            <h2
              id="footer-quick-links-heading"
              className="text-sm font-bold uppercase tracking-[0.16em] text-white"
            >
              Quick Links
            </h2>
            <ul className="mt-4 space-y-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClassName}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-account-links-heading">
            <h2
              id="footer-account-links-heading"
              className="text-sm font-bold uppercase tracking-[0.16em] text-white"
            >
              Account
            </h2>
            <ul className="mt-4 space-y-3">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClassName}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.16em] text-white">
              Contact Information
            </h2>
            <p className="mt-4 text-sm leading-7 text-rose-100/90">
              Have a question about donating blood or using the platform? Visit
              our Contact Us section for support.
            </p>
            <Link
              href="/#contact-section-heading"
              className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-rose-200/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-rose-200/50 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-red-950 motion-reduce:transition-none"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"
                />
              </svg>
              Contact Us
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-rose-100/80 sm:flex-row sm:items-center sm:justify-between">
          <p>© {COPYRIGHT_YEAR} Blood Donation. All rights reserved.</p>
          <p>Every drop counts. Thank you for helping save lives.</p>
        </div>
      </div>
    </footer>
  );
}
