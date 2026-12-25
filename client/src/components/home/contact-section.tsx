"use client";

import { useState, type FormEvent } from "react";

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 motion-reduce:transition-none";

const labelClassName = "mb-1.5 block text-sm font-semibold text-slate-700";

export default function ContactSection() {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage(
      "Online contact submission is not available yet, so your message was not sent. Please use the official contact number once it is configured.",
    );
  }

  return (
    <section
      aria-labelledby="contact-section-heading"
      className="bg-gradient-to-b from-slate-50 to-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">
            Contact Us
          </p>
          <h2
            id="contact-section-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
          >
            Get in Touch
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">
            Have a question about blood donation or using the platform? Reach out
            to the Blood Donation team and we will be glad to help.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            <h3 className="text-xl font-bold tracking-tight text-slate-900">
              Send us a message
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Fill in the form below with your question or feedback. Fields marked
              with <span aria-hidden="true" className="font-semibold text-red-700">*</span>
              <span className="sr-only">an asterisk</span> are required.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-full-name" className={labelClassName}>
                    Full Name <span aria-hidden="true" className="text-red-700">*</span>
                  </label>
                  <input
                    id="contact-full-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    placeholder="Your full name"
                    className={inputClassName}
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className={labelClassName}>
                    Email Address <span aria-hidden="true" className="text-red-700">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    placeholder="you@example.com"
                    className={inputClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className={labelClassName}>
                  Subject <span aria-hidden="true" className="text-red-700">*</span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  placeholder="How can we help?"
                  className={inputClassName}
                />
              </div>
              

              <div>
                <label htmlFor="contact-message" className={labelClassName}>
                  Message <span aria-hidden="true" className="text-red-700">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  required
                  placeholder="Write your message here..."
                  className={`${inputClassName} resize-y`}
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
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
                      d="m21.5 2.5-9.8 19-3.1-8.6-8.6-3.1 21.5-7.3Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21.5 2.5-12.9 10.4"
                    />
                  </svg>
                  Send Message
                </button>

                <p className="text-xs leading-5 text-slate-500">
                  Online submission is not connected yet.
                </p>
              </div>

              <div aria-live="polite" role="status">
                {statusMessage ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                    {statusMessage}
                  </p>
                ) : null}
              </div>
            </form>
          </div>

          <aside className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-600 via-red-700 to-rose-800 p-6 text-white shadow-xl shadow-red-900/15 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -left-12 h-52 w-52 rounded-full border border-white/15"
            />

            <div className="relative flex h-full flex-col">
              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20"
              >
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
                    d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"
                  />
                </svg>
              </span>

              <h3 className="mt-6 text-2xl font-bold tracking-tight">
                Contact Information
              </h3>
              <p className="mt-3 text-sm leading-7 text-red-100">
                Prefer to speak with someone? Call the Blood Donation team for
                help with donor registration, donation requests, or platform
                questions.
              </p>

              <div className="mt-8 rounded-xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-100">
                  Contact Number
                </p>
                <p className="mt-2 text-xl font-bold tracking-wide text-white">
                  [Contact Number]
                </p>
                <p className="mt-2 text-xs leading-5 text-red-100">
                  An official contact number has not been configured yet. This
                  placeholder will be replaced when the number is available.
                </p>
              </div>

              <div className="mt-auto pt-8">
                <div className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/5 p-4">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-100"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path strokeLinecap="round" d="M12 11v5" />
                    <circle cx="12" cy="7.5" r="0.75" fill="currentColor" stroke="none" />
                  </svg>
                  <p className="text-sm leading-6 text-red-50">
                    Online messages cannot be sent until a contact submission
                    endpoint is available. No message is stored or submitted
                    from this form.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
