"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ApiError,
  createDonationRequest,
  type AuthSession,
  type CreateDonationRequestInput,
} from "../../lib/api";
import type { BloodGroup } from "../../lib/domain";
import {
  buildDonationRequestCreatePayload,
  validateDonationRequest,
  type DonationRequestErrors,
  type DonationRequestField,
} from "../../lib/donation-request-validation";
import { useAuth } from "../auth/auth-provider";
import { BloodGroupSelect } from "../forms/blood-group-select";
import { DistrictSelect } from "../locations/district-select";
import { UpazilaSelect } from "../locations/upazila-select";

interface FormState {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup | "";
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

interface FormFieldErrorProps {
  id: string;
  message?: string;
}

const INITIAL_VALUES: FormState = {
  recipientName: "",
  recipientDistrict: "",
  recipientUpazila: "",
  hospitalName: "",
  fullAddress: "",
  bloodGroup: "",
  donationDate: "",
  donationTime: "",
  requestMessage: "",
};

const REQUEST_FIELDS: DonationRequestField[] = [
  "recipientName",
  "recipientDistrict",
  "recipientUpazila",
  "hospitalName",
  "fullAddress",
  "bloodGroup",
  "donationDate",
  "donationTime",
  "requestMessage",
];

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 motion-reduce:transition-none";

const readOnlyInputClassName =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30";

const labelClassName = "mb-1.5 block text-sm font-medium text-slate-700";

function FieldError({ id, message }: FormFieldErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="mt-1.5 text-sm text-red-700">
      {message}
    </p>
  );
}

export default function CreateDonationRequestForm({
  session,
}: {
  session: AuthSession;
}) {
  const router = useRouter();
  const { logout } = useAuth();
  const [values, setValues] = useState<FormState>(INITIAL_VALUES);
  const [localErrors, setLocalErrors] = useState<DonationRequestErrors>({});
  const [serverFieldErrors, setServerFieldErrors] = useState<DonationRequestErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const errors: DonationRequestErrors = {
    ...serverFieldErrors,
    ...localErrors,
  };

  const requesterName = session.user.name?.trim() || "Not available";
  const requesterEmail = session.user.email?.trim() || "Not available";

  function clearFieldError(field: DonationRequestField) {
    setLocalErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    clearFieldError(field as DonationRequestField);
  }

  function handleDistrictChange(value: string) {
    setValues((current) => ({
      ...current,
      recipientDistrict: value,
      recipientUpazila: "",
    }));
    setLocalErrors((current) => {
      const next = { ...current };
      delete next.recipientDistrict;
      delete next.recipientUpazila;
      return next;
    });
    setServerFieldErrors((current) => {
      const next = { ...current };
      delete next.recipientDistrict;
      delete next.recipientUpazila;
      return next;
    });
  }

  function handleError(error: unknown) {
    if (!(error instanceof ApiError)) {
      setServerError("Unable to create the donation request. Please try again.");
      return;
    }

    if (error.status === 401 || error.status === 403) {
      return;
    }

    if (error.code === "VALIDATION_ERROR" && error.details.length > 0) {
      const fieldErrors: DonationRequestErrors = {};
      for (const detail of error.details) {
        if (REQUEST_FIELDS.includes(detail.field as DonationRequestField)) {
          fieldErrors[detail.field as DonationRequestField] = detail.issue;
        }
      }
      if (Object.keys(fieldErrors).length > 0) {
        setServerFieldErrors(fieldErrors);
        setServerError("Please check the highlighted fields and try again.");
        return;
      }
    }

    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      setServerError(
        "Unable to reach the server. Please check your connection and try again.",
      );
    } else if (error.status === 404) {
      setServerError("The donation request service is unavailable. Please try again later.");
    } else if (error.status === 409) {
      setServerError("The request could not be completed. Please try again.");
    } else if (error.status >= 500) {
      setServerError(
        "Unable to create the donation request right now. Please try again later.",
      );
    } else {
      setServerError("Unable to create the donation request. Please try again.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const validationErrors = validateDonationRequest({
      recipientName: values.recipientName,
      recipientDistrict: values.recipientDistrict,
      recipientUpazila: values.recipientUpazila,
      hospitalName: values.hospitalName,
      fullAddress: values.fullAddress,
      bloodGroup: values.bloodGroup,
      donationDate: values.donationDate,
      donationTime: values.donationTime,
      requestMessage: values.requestMessage,
    });

    if (Object.keys(validationErrors).length > 0) {
      setLocalErrors(validationErrors);
      setServerError("Please check the highlighted fields and try again.");
      return;
    }

    if (!values.bloodGroup) {
      return;
    }

    const payload = buildDonationRequestCreatePayload({
      recipientName: values.recipientName,
      recipientDistrict: values.recipientDistrict,
      recipientUpazila: values.recipientUpazila,
      hospitalName: values.hospitalName,
      fullAddress: values.fullAddress,
      bloodGroup: values.bloodGroup,
      donationDate: values.donationDate,
      donationTime: values.donationTime,
      requestMessage: values.requestMessage,
    });

    const body: CreateDonationRequestInput = {
      ...payload,
      bloodGroup: values.bloodGroup,
    };

    setSubmitting(true);
    setServerError(null);
    setServerFieldErrors({});

    try {
      const created = await createDonationRequest(session.token, body);
      router.replace(`/donation-requests/${created.id}?created=1`);
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403)
      ) {
        if (error.status === 401) {
          await logout().catch(() => undefined);
        }
        if (error.status === 403) {
          setServerError("Your account is not permitted to create donation requests.");
        } else {
          router.replace("/login");
        }
        return;
      }
      handleError(error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      id="create-donation-request-form"
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
    >
      {serverError ? (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          {serverError}
        </div>
      ) : null}

      <div className="space-y-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">
            Requester Information
          </p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="create-requester-name" className={labelClassName}>
                Requester Name
              </label>
              <input
                id="create-requester-name"
                type="text"
                value={requesterName}
                readOnly
                aria-readonly="true"
                className={readOnlyInputClassName}
              />
            </div>
            <div>
              <label htmlFor="create-requester-email" className={labelClassName}>
                Requester Email
              </label>
              <input
                id="create-requester-email"
                type="email"
                value={requesterEmail}
                readOnly
                aria-readonly="true"
                className={readOnlyInputClassName}
              />
            </div>
          </div>
        </div>

        <div className="space-y-5 border-t border-slate-200 pt-6">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">
            Recipient and Donation Details
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="create-recipient-name" className={labelClassName}>
                Recipient Name{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="create-recipient-name"
                type="text"
                required
                maxLength={100}
                value={values.recipientName}
                onChange={(event) => updateField("recipientName", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.recipientName ? true : undefined}
                aria-describedby={
                  errors.recipientName ? "create-recipient-name-error" : undefined
                }
                placeholder="Recipient's full name"
                className={inputClassName}
              />
              <FieldError
                id="create-recipient-name-error"
                message={errors.recipientName}
              />
            </div>

            <div>
              <label htmlFor="create-hospital-name" className={labelClassName}>
                Hospital Name{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="create-hospital-name"
                type="text"
                required
                maxLength={150}
                value={values.hospitalName}
                onChange={(event) => updateField("hospitalName", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.hospitalName ? true : undefined}
                aria-describedby={
                  errors.hospitalName ? "create-hospital-name-error" : undefined
                }
                placeholder="Hospital or clinic name"
                className={inputClassName}
              />
              <FieldError id="create-hospital-name-error" message={errors.hospitalName} />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <DistrictSelect
                id="create-recipient-district"
                label="Recipient District"
                value={values.recipientDistrict}
                onChange={handleDistrictChange}
                disabled={submitting}
                required
              />
              <FieldError
                id="create-recipient-district-error"
                message={errors.recipientDistrict}
              />
            </div>

            <div>
              <UpazilaSelect
                id="create-recipient-upazila"
                label="Recipient Upazila"
                district={values.recipientDistrict}
                value={values.recipientUpazila}
                onChange={(value) => updateField("recipientUpazila", value)}
                disabled={submitting}
                required
              />
              <FieldError
                id="create-recipient-upazila-error"
                message={errors.recipientUpazila}
              />
            </div>

            <BloodGroupSelect
              id="create-blood-group"
              label="Blood Group"
              value={values.bloodGroup}
              onChange={(value) => updateField("bloodGroup", value)}
              disabled={submitting}
              required
              error={errors.bloodGroup}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="create-donation-date" className={labelClassName}>
                Donation Date{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="create-donation-date"
                type="date"
                required
                value={values.donationDate}
                onChange={(event) => updateField("donationDate", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.donationDate ? true : undefined}
                aria-describedby={
                  errors.donationDate ? "create-donation-date-error" : undefined
                }
                className={inputClassName}
              />
              <FieldError
                id="create-donation-date-error"
                message={errors.donationDate}
              />
            </div>

            <div>
              <label htmlFor="create-donation-time" className={labelClassName}>
                Donation Time{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="create-donation-time"
                type="time"
                required
                value={values.donationTime}
                onChange={(event) => updateField("donationTime", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.donationTime ? true : undefined}
                aria-describedby={
                  errors.donationTime ? "create-donation-time-error" : undefined
                }
                className={inputClassName}
              />
              <FieldError
                id="create-donation-time-error"
                message={errors.donationTime}
              />
            </div>
          </div>

          <div>
            <label htmlFor="create-full-address" className={labelClassName}>
              Full Address{" "}
              <span aria-hidden="true" className="text-red-700">
                *
              </span>
            </label>
            <input
              id="create-full-address"
              type="text"
              required
              maxLength={250}
              value={values.fullAddress}
              onChange={(event) => updateField("fullAddress", event.target.value)}
              disabled={submitting}
              aria-invalid={errors.fullAddress ? true : undefined}
              aria-describedby={
                errors.fullAddress ? "create-full-address-error" : undefined
              }
              placeholder="Street address, ward, area"
              className={inputClassName}
            />
            <FieldError id="create-full-address-error" message={errors.fullAddress} />
          </div>

          <div>
            <label htmlFor="create-message" className={labelClassName}>
              Request Message{" "}
              <span aria-hidden="true" className="text-red-700">
                *
              </span>
            </label>
            <textarea
              id="create-message"
              rows={5}
              required
              maxLength={1000}
              value={values.requestMessage}
              onChange={(event) => updateField("requestMessage", event.target.value)}
              disabled={submitting}
              aria-invalid={errors.requestMessage ? true : undefined}
              aria-describedby={
                errors.requestMessage ? "create-message-error" : undefined
              }
              placeholder="Add any relevant information for donors"
              className={`${inputClassName} resize-y`}
            />
            <FieldError id="create-message-error" message={errors.requestMessage} />
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
        <Link
          href="/dashboard/my-donation-requests"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400 motion-reduce:transition-none"
        >
          {submitting ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
              Submitting...
            </>
          ) : (
            "Request"
          )}
        </button>
      </div>
    </form>
  );
}
