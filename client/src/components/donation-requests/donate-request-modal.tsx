"use client";

import { useEffect, useRef } from "react";
import type { DonationRequest } from "../../lib/api";

export interface DonateRequestModalProps {
  request: DonationRequest;
  donorName: string;
  donorEmail: string;
  loading: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

const labelClassName = "mb-1.5 block text-sm font-medium text-slate-700";
const readOnlyInputClassName =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30";

export default function DonateRequestModal({
  request,
  donorName,
  donorEmail,
  loading,
  error,
  onCancel,
  onConfirm,
}: DonateRequestModalProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close donation confirmation"
        className="absolute inset-0 bg-slate-950/60"
        onClick={() => {
          if (!loading) {
            onCancel();
          }
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="donate-request-title"
        aria-describedby="donate-request-description"
        aria-busy={loading}
        className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2
          id="donate-request-title"
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          Confirm donation?
        </h2>
        <p
          id="donate-request-description"
          className="mt-2 text-sm leading-6 text-slate-600"
        >
          You are confirming your donation for{" "}
          <span className="font-semibold text-slate-900">
            {request.recipientName}
          </span>{" "}
          in {request.recipientDistrict}, {request.recipientUpazila}. The request
          will move to In Progress.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!loading) {
              onConfirm();
            }
          }}
          noValidate
          className="mt-5"
        >
          <div className="space-y-4">
            <div>
              <label htmlFor="donate-donor-name" className={labelClassName}>
                Donor Name
              </label>
              <input
                id="donate-donor-name"
                type="text"
                value={donorName}
                readOnly
                aria-readonly="true"
                className={readOnlyInputClassName}
              />
            </div>
            <div>
              <label htmlFor="donate-donor-email" className={labelClassName}>
                Donor Email
              </label>
              <input
                id="donate-donor-email"
                type="email"
                value={donorEmail}
                readOnly
                aria-readonly="true"
                className={readOnlyInputClassName}
              />
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-800"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              ref={cancelButtonRef}
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400 motion-reduce:transition-none"
            >
              {loading ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                  />
                  Confirming...
                </>
              ) : (
                "Confirm"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
