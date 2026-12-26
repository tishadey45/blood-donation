"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ApiError,
  registerUser,
  type ApiFieldError,
  type RegisteredUser,
} from "../../lib/api";
import type { BloodGroup } from "../../lib/domain";
import {
  validateRegistration,
  type RegistrationErrors,
  type RegistrationField,
} from "../../lib/registration-validation";
import AvatarUpload from "./avatar-upload";
import { BloodGroupSelect } from "../forms/blood-group-select";
import { DistrictSelect } from "../locations/district-select";
import { UpazilaSelect } from "../locations/upazila-select";

interface FormState {
  name: string;
  email: string;
  bloodGroup: BloodGroup | "";
  district: string;
  upazila: string;
  password: string;
  confirmPassword: string;
}

const INITIAL_FORM_STATE: FormState = {
  name: "",
  email: "",
  bloodGroup: "",
  district: "",
  upazila: "",
  password: "",
  confirmPassword: "",
};

const REGISTRATION_FIELDS: RegistrationField[] = [
  "name",
  "email",
  "avatar",
  "bloodGroup",
  "district",
  "upazila",
  "password",
  "confirmPassword",
];

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 motion-reduce:transition-none";

const labelClassName = "mb-1.5 block text-sm font-medium text-slate-700";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-sm text-red-700">
      {message}
    </p>
  );
}

function toFieldErrors(details: ApiFieldError[]): RegistrationErrors {
  const fieldErrors: RegistrationErrors = {};

  for (const detail of details) {
    if (REGISTRATION_FIELDS.includes(detail.field as RegistrationField)) {
      fieldErrors[detail.field as RegistrationField] = detail.issue;
    }
  }

  return fieldErrors;
}

export default function RegisterForm() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM_STATE);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<RegisteredUser | null>(
    null,
  );

  function clearFieldError(field: RegistrationField) {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    clearFieldError(field);
  }

  function handleDistrictChange(value: string) {
    setForm((current) => ({
      ...current,
      district: value,
      upazila: "",
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.district;
      delete next.upazila;
      return next;
    });
    setFormError(null);
  }

  function handleAvatarChange(url: string | null) {
    setAvatarUrl(url);
    if (url) {
      clearFieldError("avatar");
    }
  }

  function handleRegistrationError(error: unknown) {
    if (!(error instanceof ApiError)) {
      setFormError("Unable to create your account. Please try again.");
      return;
    }

    if (error.code === "EMAIL_IN_USE") {
      setErrors({ email: "An account with this email already exists." });
      setFormError("An account with this email already exists.");
      return;
    }

    if (error.code === "VALIDATION_ERROR" && error.details.length > 0) {
      const fieldErrors = toFieldErrors(error.details);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        setFormError("Please check the highlighted fields and try again.");
        return;
      }
    }

    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      setFormError(
        error.message || "Unable to reach the server. Please try again.",
      );
      return;
    }

    if (error.status >= 500) {
      setFormError(
        "Unable to create your account right now. Please try again later.",
      );
      return;
    }

    setFormError(error.message || "Unable to create your account. Please try again.");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const validationErrors = validateRegistration({
      name: form.name,
      email: form.email,
      avatar: avatarUrl ?? "",
      bloodGroup: form.bloodGroup,
      district: form.district,
      upazila: form.upazila,
      password: form.password,
      confirmPassword: form.confirmPassword,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    if (!form.bloodGroup) {
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setErrors({});

    try {
      const user = await registerUser({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        avatar: avatarUrl ?? "",
        bloodGroup: form.bloodGroup,
        district: form.district.trim(),
        upazila: form.upazila.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setRegisteredUser(user);
    } catch (error) {
      handleRegistrationError(error);
    } finally {
      setSubmitting(false);
    }
  }

  if (registeredUser) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-10"
      >
        <span
          aria-hidden="true"
          className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-7 w-7"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
          </svg>
        </span>
        <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
          Registration successful
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-600">
          Your donor account has been created for{" "}
          <span className="font-semibold text-slate-900">{registeredUser.email}</span>.
          Please log in to continue to your account.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Go to Login
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold tracking-tight text-slate-900">
        Donor registration
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Create your account to join the Blood Donation community. All fields are
        required.
      </p>

      {formError ? (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-7">
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="register-name" className={labelClassName}>
                Name <span aria-hidden="true" className="text-red-700">*</span>
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "register-name-error" : undefined}
                placeholder="Your full name"
                className={inputClassName}
              />
              <FieldError id="register-name-error" message={errors.name} />
            </div>

            <div>
              <label htmlFor="register-email" className={labelClassName}>
                Email <span aria-hidden="true" className="text-red-700">*</span>
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                maxLength={254}
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "register-email-error" : undefined}
                placeholder="you@example.com"
                className={inputClassName}
              />
              <FieldError id="register-email-error" message={errors.email} />
            </div>
          </div>

          <div>
            <AvatarUpload
              id="register-avatar"
              value={avatarUrl}
              onChange={handleAvatarChange}
              label="Avatar"
              required
              disabled={submitting}
            />
            <FieldError id="register-avatar-error" message={errors.avatar} />
          </div>
        </div>

        <div className="space-y-5">
          <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">
            Donor details
          </h3>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <BloodGroupSelect
              id="register-blood-group"
              value={form.bloodGroup}
              onChange={(value) => updateField("bloodGroup", value)}
              disabled={submitting}
              required
              error={errors.bloodGroup}
            />

            <div>
              <DistrictSelect
                id="register-district"
                value={form.district}
                onChange={handleDistrictChange}
                disabled={submitting}
                required
              />
              <FieldError id="register-district-error" message={errors.district} />
            </div>

            <div>
              <UpazilaSelect
                id="register-upazila"
                district={form.district}
                value={form.upazila}
                onChange={(value) => updateField("upazila", value)}
                disabled={submitting}
                required
              />
              <FieldError id="register-upazila-error" message={errors.upazila} />
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">
            Account security
          </h3>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="register-password" className={labelClassName}>
                Password <span aria-hidden="true" className="text-red-700">*</span>
              </label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={form.password}
                onChange={(event) => updateField("password", event.target.value)}
                disabled={submitting}
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? "register-password-error" : undefined}
                placeholder="At least 8 characters"
                className={inputClassName}
              />
              <FieldError id="register-password-error" message={errors.password} />
            </div>

            <div>
              <label htmlFor="register-confirm-password" className={labelClassName}>
                Confirm Password{" "}
                <span aria-hidden="true" className="text-red-700">*</span>
              </label>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={form.confirmPassword}
                onChange={(event) =>
                  updateField("confirmPassword", event.target.value)
                }
                disabled={submitting}
                aria-invalid={errors.confirmPassword ? true : undefined}
                aria-describedby={
                  errors.confirmPassword
                    ? "register-confirm-password-error"
                    : undefined
                }
                placeholder="Re-enter your password"
                className={inputClassName}
              />
              <FieldError
                id="register-confirm-password-error"
                message={errors.confirmPassword}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-red-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              Login
            </Link>
          </p>

          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400 motion-reduce:transition-none"
          >
            {submitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                />
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
