import Link from "next/link";

export default function Banner() {
  return (
    <section
      aria-labelledby="home-banner-heading"
      className="relative isolate overflow-hidden bg-gradient-to-br from-red-50 via-white to-rose-100"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-red-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-rose-300/30 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:py-24">
        <div className="text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-red-700 shadow-sm backdrop-blur">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-600" />
            Every drop counts
          </p>

          <h1
            id="home-banner-heading"
            className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
          >
            Give blood.
            <span className="block text-red-700">Give someone a tomorrow.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg lg:mx-0">
            A single act of kindness can bring hope to a patient and their family.
            Join our blood donation community, find donors near you, or answer a
            request when someone needs help most.
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21s-6.5-4.35-9.33-7.72C.7 10.75 1.37 7.64 3.58 6.1a4.55 4.55 0 0 1 5.66.5L12 9.25l2.76-2.65a4.55 4.55 0 0 1 5.66-.5c2.21 1.54 2.88 4.65.91 7.18C18.5 16.65 12 21 12 21Z"
                />
              </svg>
              Join as a donor
            </Link>

            <Link
              href="/search"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-6 py-3 text-sm font-semibold text-red-700 shadow-sm transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path strokeLinecap="round" d="m15.5 15.5 4.5 4.5" />
              </svg>
              Search Donors
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600 lg:justify-start">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-red-600">✓</span>
              Donor registration
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-red-600">✓</span>
              Local donor search
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-red-600">✓</span>
              Community support
            </li>
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div
            aria-hidden="true"
            className="relative overflow-hidden rounded-3xl border border-white/80 bg-gradient-to-br from-red-600 via-red-700 to-rose-800 p-6 shadow-2xl shadow-red-900/20 sm:p-8"
          >
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-16 -left-10 h-48 w-48 rounded-full border border-white/15"
            />

            <div className="relative flex items-center justify-between gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-100">
                Blood Donation
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                Life-saving community
              </span>
            </div>

            <div className="relative mt-8 flex items-center justify-center py-4">
              <div
                aria-hidden="true"
                className="absolute h-52 w-52 rounded-full border border-white/15 sm:h-64 sm:w-64"
              />
              <div
                aria-hidden="true"
                className="absolute h-40 w-40 rounded-full border border-white/20 sm:h-48 sm:w-48"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 160 190"
                className="relative h-44 w-44 drop-shadow-2xl sm:h-52 sm:w-52"
              >
                <defs>
                  <linearGradient id="banner-drop" x1="30" y1="15" x2="130" y2="175" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FFFFFF" />
                    <stop offset="1" stopColor="#FFE4E6" />
                  </linearGradient>
                </defs>
                <path
                  d="M80 10C65 35 28 78 28 119c0 29 23 52 52 52s52-23 52-52C132 78 95 35 80 10Z"
                  fill="url(#banner-drop)"
                />
                <path
                  d="M36 122h27l9-18 14 36 11-24 8 6h20"
                  fill="none"
                  stroke="#BE123C"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="relative mt-6 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-center text-lg font-bold leading-snug text-white sm:text-xl">
                One donation can be a lifeline for someone in need.
              </p>
              <p className="mt-2 text-center text-sm text-red-100">
                Be ready. Be kind. Be someone&apos;s reason to hope.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
