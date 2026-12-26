const features = [
  {
    title: "Save Lives",
    description:
      "Donated blood can support patients facing emergencies, surgery, and other critical medical needs. Your willingness to give can offer hope when every moment matters.",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-6 w-6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 21s-6.5-4.35-9.33-7.72C.7 10.75 1.37 7.64 3.58 6.1a4.55 4.55 0 0 1 5.66.5L12 9.25l2.76-2.65a4.55 4.55 0 0 1 5.66-.5c2.21 1.54 2.88 4.65.91 7.18C18.5 16.65 12 21 12 21Z"
        />
      </svg>
    ),
    iconClassName: "bg-red-50 text-red-700 ring-red-100",
  },
  {
    title: "Find Donors Easily",
    description:
      "Search for donors by blood group, district, and upazila, so help is easier to find when a patient needs it most. Clear information brings people together faster.",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-6 w-6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z"
        />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    ),
    iconClassName: "bg-rose-50 text-rose-700 ring-rose-100",
  },
  {
    title: "Build a Caring Community",
    description:
      "Donors, volunteers, and organizers strengthen their communities by responding to requests, sharing accurate information, and supporting one another with compassion.",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-6 w-6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"
        />
        <circle cx="9.5" cy="7" r="3" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 20v-1.5a4 4 0 0 0-3-3.87M16.5 4.13a3 3 0 0 1 0 5.74"
        />
      </svg>
    ),
    iconClassName: "bg-slate-100 text-slate-700 ring-slate-200",
  },
];

export default function FeaturedSection() {
  return (
    <section
      aria-labelledby="featured-section-heading"
      className="bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">
            Featured
          </p>
          <h2
            id="featured-section-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
          >
            Why Be a Blood Donor?
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">
            Blood donation is a simple act of kindness that can support patients
            in critical moments. Whether you donate, search for a donor, or
            volunteer your time, you become part of a network of care.
          </p>
        </div>

        <ul className="mt-12 grid gap-6 md:grid-cols-3 lg:gap-8">
          {features.map((feature) => (
            <li key={feature.title} className="h-full">
              <article className="group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-red-200 hover:shadow-lg hover:shadow-red-900/5 motion-reduce:transform-none motion-reduce:transition-none sm:p-7">
                <span
                  aria-hidden="true"
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 transition-colors duration-200 group-hover:bg-red-600 group-hover:text-white group-hover:ring-red-600 motion-reduce:transition-none ${feature.iconClassName}`}
                >
                  {feature.icon}
                </span>

                <h3 className="mt-6 text-xl font-bold tracking-tight text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
                  {feature.description}
                </p>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
