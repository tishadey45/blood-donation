"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { DonationRequest, UpdateDonationRequestInput } from "../../lib/api";
import type { BloodGroup } from "../../lib/domain";
import {
  buildDonationRequestUpdatePayload,
  validateDonationRequest,
  type DonationRequestErrors,
  type DonationRequestField,
} from "../../lib/donation-request-validation";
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

export interface DonationRequestFormProps {
  request: DonationRequest;
  saving: boolean;
  serverFieldErrors: DonationRequestErrors;
  serverError: string | null;
  onSubmit: (payload: UpdateDonationRequestInput) => void;
  cancelHref: string;
}

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 motion-reduce:transition-none";

const readOnlyInputClassName =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30";

const labelClassName = "mb-1.5 block text-sm font-medium text-slate-700";

function toFormState(request: DonationRequest): FormState {
  return {
    recipientName: request.recipientName,
    recipientDistrict: request.recipientDistrict,
    recipientUpazila: request.recipientUpazila,
    hospitalName: request.hospitalName,
    fullAddress: request.fullAddress,
    bloodGroup: request.bloodGroup,
    donationDate: request.donationDate,
    donationTime: request.donationTime,
    requestMessage: request.requestMessage,
  };
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="mt-1.5 text-sm text-red-700">
      {message}
    </p>
  );
}

export default function DonationRequestForm({
  request,
  saving,
  serverFieldErrors,
  serverError,
  onSubmit,
  cancelHref,
}: DonationRequestFormProps) {
  const [values, setValues] = useState<FormState>(() => toFormState(request));
  const [localErrors, setLocalErrors] = useState<DonationRequestErrors>({});

  const errors: DonationRequestErrors = {
    ...serverFieldErrors,
    ...localErrors,
  };

  function clearLocalError(field: DonationRequestField) {
    setLocalErrors((current) => {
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
    clearLocalError(field as DonationRequestField);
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
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) {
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
      return;
    }

    if (!values.bloodGroup) {
      return;
    }

    const payload = buildDonationRequestUpdatePayload({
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

    onSubmit({
      ...payload,
      bloodGroup: values.bloodGroup,
    });
  }

  return (
    <form
      id="donation-request-form"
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
              <label htmlFor="request-requester-name" className={labelClassName}>
                Requester Name
              </label>
              <input
                id="request-requester-name"
                type="text"
                value={request.requesterName}
                readOnly
                aria-readonly="true"
                className={readOnlyInputClassName}
              />
            </div>
            <div>
              <label htmlFor="request-requester-email" className={labelClassName}>
                Requester Email
              </label>
              <input
                id="request-requester-email"
                type="email"
                value={request.requesterEmail}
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
              <label htmlFor="request-recipient-name" className={labelClassName}>
                Recipient Name{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="request-recipient-name"
                type="text"
                required
                maxLength={100}
                value={values.recipientName}
                onChange={(event) => updateField("recipientName", event.target.value)}
                disabled={saving}
                aria-invalid={errors.recipientName ? true : undefined}
                aria-describedby={
                  errors.recipientName ? "request-recipient-name-error" : undefined
                }
                placeholder="Recipient's full name"
                className={inputClassName}
              />
              <FieldError
                id="request-recipient-name-error"
                message={errors.recipientName}
              />
            </div>

            <div>
              <label htmlFor="request-hospital-name" className={labelClassName}>
                Hospital Name{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="request-hospital-name"
                type="text"
                required
                maxLength={150}
                value={values.hospitalName}
                onChange={(event) => updateField("hospitalName", event.target.value)}
                disabled={saving}
                aria-invalid={errors.hospitalName ? true : undefined}
                aria-describedby={
                  errors.hospitalName ? "request-hospital-name-error" : undefined
                }
                placeholder="Hospital or clinic name"
                className={inputClassName}
              />
              <FieldError id="request-hospital-name-error" message={errors.hospitalName} />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <DistrictSelect
                id="request-recipient-district"
                label="Recipient District"
                value={values.recipientDistrict}
                onChange={handleDistrictChange}
                disabled={saving}
                required
              />
              <FieldError
                id="request-recipient-district-error"
                message={errors.recipientDistrict}
              />
            </div>

            <div>
              <UpazilaSelect
                id="request-recipient-upazila"
                label="Recipient Upazila"
                district={values.recipientDistrict}
                value={values.recipientUpazila}
                onChange={(value) => updateField("recipientUpazila", value)}
                disabled={saving}
                required
              />
              <FieldError
                id="request-recipient-upazila-error"
                message={errors.recipientUpazila}
              />
            </div>

            <BloodGroupSelect
              id="request-blood-group"
              label="Blood Group"
              value={values.bloodGroup}
              onChange={(value) => updateField("bloodGroup", value)}
              disabled={saving}
              required
              error={errors.bloodGroup}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="request-donation-date" className={labelClassName}>
                Donation Date{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="request-donation-date"
                type="date"
                required
                value={values.donationDate}
                onChange={(event) => updateField("donationDate", event.target.value)}
                disabled={saving}
                aria-invalid={errors.donationDate ? true : undefined}
                aria-describedby={
                  errors.donationDate ? "request-donation-date-error" : undefined
                }
                className={inputClassName}
              />
              <FieldError
                id="request-donation-date-error"
                message={errors.donationDate}
              />
            </div>

            <div>
              <label htmlFor="request-donation-time" className={labelClassName}>
                Donation Time{" "}
                <span aria-hidden="true" className="text-red-700">
                  *
                </span>
              </label>
              <input
                id="request-donation-time"
                type="time"
                required
                value={values.donationTime}
                onChange={(event) => updateField("donationTime", event.target.value)}
                disabled={saving}
                aria-invalid={errors.donationTime ? true : undefined}
                aria-describedby={
                  errors.donationTime ? "request-donation-time-error" : undefined
                }
                className={inputClassName}
              />
              <FieldError
                id="request-donation-time-error"
                message={errors.donationTime}
              />
            </div>
          </div>

          <div>
            <label htmlFor="request-full-address" className={labelClassName}>
              Full Address{" "}
              <span aria-hidden="true" className="text-red-700">
                *
              </span>
            </label>
            <input
              id="request-full-address"
              type="text"
              required
              maxLength={250}
              value={values.fullAddress}
              onChange={(event) => updateField("fullAddress", event.target.value)}
              disabled={saving}
              aria-invalid={errors.fullAddress ? true : undefined}
              aria-describedby={
                errors.fullAddress ? "request-full-address-error" : undefined
              }
              placeholder="Street address, ward, area"
              className={inputClassName}
            />
            <FieldError id="request-full-address-error" message={errors.fullAddress} />
          </div>

          <div>
            <label htmlFor="request-message" className={labelClassName}>
              Request Message{" "}
              <span aria-hidden="true" className="text-red-700">
                *
              </span>
            </label>
            <textarea
              id="request-message"
              rows={5}
              required
              maxLength={1000}
              value={values.requestMessage}
              onChange={(event) => updateField("requestMessage", event.target.value)}
              disabled={saving}
              aria-invalid={errors.requestMessage ? true : undefined}
              aria-describedby={
                errors.requestMessage ? "request-message-error" : undefined
              }
              placeholder="Add any relevant information for donors"
              className={`${inputClassName} resize-y`}
            />
            <FieldError id="request-message-error" message={errors.requestMessage} />
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400 motion-reduce:transition-none"
        >
          {saving ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
              Updating...
            </>
          ) : (
            "Update Donation Request"
          )}
        </button>
      </div>
    </form>
  );
}
