"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  validateFundingForm,
  type FundingFormErrors,
  type FundingFormValues,
  type ValidatedFundingInput,
} from "../../lib/funding-validation";

export interface GiveFundModalProps {
  loading: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (values: ValidatedFundingInput) => void;
}

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClassName = "mb-1.5 block text-sm font-medium text-slate-700";

export default function GiveFundModal({
  loading,
  error,
  onCancel,
  onSubmit,
}: GiveFundModalProps) {
  const amountInputRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<FundingFormValues>({
    amount: "",
    phone: "",
    postcode: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FundingFormErrors>({});

  useEffect(() => {
    amountInputRef.current?.focus();
  }, []);

  useEffect(() => {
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

  function updateField(field: keyof FundingFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) {
      return;
    }

    const result = validateFundingForm(values);
    if (!result.valid || !result.value) {
      setFieldErrors(result.errors);
      return;
    }

    setFieldErrors({});
    onSubmit(result.value);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close Give Fund dialog"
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
        aria-labelledby="give-fund-title"
        aria-describedby="give-fund-description"
        aria-busy={loading}
        className="relative z-10 max-h-[calc(100vh-3rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2
          id="give-fund-title"
          className="text-lg font-bold tracking-tight text-slate-900"
        >
          Give Fund
        </h2>
        <p
          id="give-fund-description"
          className="mt-2 text-sm leading-6 text-slate-600"
        >
          Enter the amount you would like to contribute. You will be redirected
          to SSLCommerz to complete the payment securely.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5">
          <div className="space-y-4">
            <div>
              <label htmlFor="funding-amount" className={labelClassName}>
                Amount (BDT)
              </label>
              <input
                ref={amountInputRef}
                id="funding-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="100.00"
                value={values.amount}
                onChange={(event) => updateField("amount", event.target.value)}
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.amount)}
                aria-describedby={
                  fieldErrors.amount ? "funding-amount-error" : "funding-amount-help"
                }
                className={inputClassName}
              />
              {fieldErrors.amount ? (
                <p
                  id="funding-amount-error"
                  role="alert"
                  className="mt-1.5 text-xs leading-5 text-red-700"
                >
                  {fieldErrors.amount}
                </p>
              ) : (
                <p
                  id="funding-amount-help"
                  className="mt-1.5 text-xs leading-5 text-slate-500"
                >
                  Minimum 1 BDT, maximum 100000 BDT, up to 2 decimal places.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="funding-phone" className={labelClassName}>
                Phone Number{" "}
                <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="funding-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="01712345678"
                value={values.phone}
                onChange={(event) => updateField("phone", event.target.value)}
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={
                  fieldErrors.phone ? "funding-phone-error" : "funding-phone-help"
                }
                className={inputClassName}
              />
              {fieldErrors.phone ? (
                <p
                  id="funding-phone-error"
                  role="alert"
                  className="mt-1.5 text-xs leading-5 text-red-700"
                >
                  {fieldErrors.phone}
                </p>
              ) : (
                <p
                  id="funding-phone-help"
                  className="mt-1.5 text-xs leading-5 text-slate-500"
                >
                  Optional in sandbox mode; required when live payments are
                  enabled.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="funding-postcode" className={labelClassName}>
                Postcode{" "}
                <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="funding-postcode"
                name="postcode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="1207"
                value={values.postcode}
                onChange={(event) =>
                  updateField("postcode", event.target.value)
                }
                disabled={loading}
                aria-invalid={Boolean(fieldErrors.postcode)}
                aria-describedby={
                  fieldErrors.postcode
                    ? "funding-postcode-error"
                    : "funding-postcode-help"
                }
                className={inputClassName}
              />
              {fieldErrors.postcode ? (
                <p
                  id="funding-postcode-error"
                  role="alert"
                  className="mt-1.5 text-xs leading-5 text-red-700"
                >
                  {fieldErrors.postcode}
                </p>
              ) : (
                <p
                  id="funding-postcode-help"
                  className="mt-1.5 text-xs leading-5 text-slate-500"
                >
                  4-digit Bangladeshi postcode. Required when live payments are
                  enabled.
                </p>
              )}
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

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Card details are entered only on SSLCommerz&apos;s secure payment
            page and are never stored by this application.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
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
                  Starting payment...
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
