"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ApiError,
  getAuthSession,
  getMyProfile,
  updateMyProfile,
  type ProfileUser,
} from "../../lib/api";
import { useAuth } from "../auth/auth-provider";
import type { BloodGroup } from "../../lib/domain";
import {
  buildProfileUpdatePayload,
  validateProfile,
  type ProfileErrors,
  type ProfileField,
  type ProfileFormValues,
} from "../../lib/profile-validation";
import AvatarUpload from "../auth/avatar-upload";
import { BloodGroupSelect } from "../forms/blood-group-select";
import { DistrictSelect } from "../locations/district-select";
import { UpazilaSelect } from "../locations/upazila-select";

interface ProfileDraft {
  name: string;
  avatar: string;
  bloodGroup: BloodGroup | "";
  district: string;
  upazila: string;
}

const PROFILE_FIELDS: ProfileField[] = [
  "name",
  "avatar",
  "bloodGroup",
  "district",
  "upazila",
];

const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:bg-slate-100 motion-reduce:transition-none";

const readOnlyInputClassName =
  "w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30";

const labelClassName = "mb-1.5 block text-sm font-medium text-slate-700";

function toDraft(profile: ProfileUser): ProfileDraft {
  return {
    name: profile.name,
    avatar: profile.avatar ?? "",
    bloodGroup: profile.bloodGroup,
    district: profile.district,
    upazila: profile.upazila,
  };
}

function getInitials(name: string, email: string): string {
  const source = (name || email || "?").trim();
  if (!source) {
    return "?";
  }

  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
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

export default function ProfileForm() {
  const router = useRouter();
  const { logout } = useAuth();
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const session = await getAuthSession();
        if (!active) {
          return;
        }
        if (!session) {
          router.replace("/login");
          return;
        }

        if (session.user.status !== "ACTIVE") {
          await logout().catch(() => undefined);
          if (!active) {
            return;
          }
          router.replace("/login");
          return;
        }

        const me = await getMyProfile(session.token);
        if (!active) {
          return;
        }

        setToken(session.token);
        setProfile(me);
        setDraft(toDraft(me));
        setLoadError(null);
        setLoading(false);
      } catch (error) {
        if (!active) {
          return;
        }

        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          await logout().catch(() => undefined);
          if (!active) {
            return;
          }
          router.replace("/login");
          return;
        }

        if (error instanceof ApiError && (error.status === 0 || error.code === "NETWORK_ERROR")) {
          setLoadError(
            "Unable to reach the server. Please check your connection and try again.",
          );
        } else {
          setLoadError("Unable to load your profile. Please try again.");
        }
        setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [router, retryKey, logout]);

  function clearFieldError(field: ProfileField) {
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

  function updateDraft<K extends keyof ProfileDraft>(
    field: K,
    value: ProfileDraft[K],
  ) {
    setDraft((current) => (current ? { ...current, [field]: value } : current));
    clearFieldError(field as ProfileField);
    setSuccessMessage(null);
  }

  function handleDistrictChange(value: string) {
    setDraft((current) =>
      current
        ? {
            ...current,
            district: value,
            upazila: "",
          }
        : current,
    );
    setErrors((current) => {
      const next = { ...current };
      delete next.district;
      delete next.upazila;
      return next;
    });
    setFormError(null);
    setSuccessMessage(null);
  }

  function handleAvatarChange(url: string | null) {
    updateDraft("avatar", url ?? "");
  }

  function handleEdit() {
    if (!profile) {
      return;
    }

    setDraft(toDraft(profile));
    setEditing(true);
    setErrors({});
    setFormError(null);
    setSuccessMessage(null);
  }

  function handleCancel() {
    if (!profile) {
      return;
    }

    setDraft(toDraft(profile));
    setEditing(false);
    setErrors({});
    setFormError(null);
  }

  async function handleUpdateError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 401 || error.status === 403) {
        await logout().catch(() => undefined);
        router.replace("/login");
        return;
      }

      if (error.code === "VALIDATION_ERROR" && error.details.length > 0) {
        const fieldErrors: ProfileErrors = {};
        for (const detail of error.details) {
          if (PROFILE_FIELDS.includes(detail.field as ProfileField)) {
            fieldErrors[detail.field as ProfileField] = detail.issue;
          }
        }
        if (Object.keys(fieldErrors).length > 0) {
          setErrors(fieldErrors);
          setFormError("Please check the highlighted fields and try again.");
          return;
        }
      }

      if (error.status === 0 || error.code === "NETWORK_ERROR") {
        setFormError(
          "Unable to reach the server. Please check your connection and try again.",
        );
        return;
      }

      if (error.status >= 500) {
        setFormError(
          "Unable to update your profile right now. Please try again later.",
        );
        return;
      }

      setFormError(
        error.message || "Unable to update your profile. Please try again.",
      );
      return;
    }

    setFormError("Unable to update your profile. Please try again.");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editing || !draft || !token || saving) {
      return;
    }

    const values: ProfileFormValues = {
      name: draft.name,
      avatar: draft.avatar,
      bloodGroup: draft.bloodGroup,
      district: draft.district,
      upazila: draft.upazila,
    };
    const validationErrors = validateProfile(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    if (!draft.bloodGroup) {
      return;
    }

    setSaving(true);
    setFormError(null);
    setSuccessMessage(null);

    try {
      const payload = buildProfileUpdatePayload(values);
      const updated = await updateMyProfile(token, {
        ...payload,
        bloodGroup: draft.bloodGroup,
      });
      setProfile(updated);
      setDraft(toDraft(updated));
      setEditing(false);
      setErrors({});
      setSuccessMessage("Profile updated successfully.");
    } catch (error) {
      await handleUpdateError(error);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main>
        <div
          role="status"
          className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">Loading profile...</p>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main>
        <section
          role="alert"
          className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm sm:p-8"
        >
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Unable to load profile
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setRetryKey((current) => current + 1);
            }}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (!profile || !draft) {
    return (
      <main>
        <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Profile unavailable
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            We could not find your profile information.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Account
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            My Profile
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            View and update your Blood Donation profile information.
          </p>
        </header>

        {!editing ? (
          <div
            key="view-actions"
            className="flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={handleEdit}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              Edit Profile
            </button>
          </div>
        ) : (
          <div
            key="edit-actions"
            className="flex flex-wrap items-center gap-3"
          >
            <button
              type="submit"
              form="profile-form"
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
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {successMessage ? (
        <p
          role="status"
          className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {successMessage}
        </p>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          {formError}
        </div>
      ) : null}

      <form
        id="profile-form"
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className={labelClassName}>
              Name
            </label>
            {editing ? (
              <input
                id="profile-name"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={draft.name}
                onChange={(event) => updateDraft("name", event.target.value)}
                disabled={saving}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "profile-name-error" : undefined}
                placeholder="Your full name"
                className={inputClassName}
              />
            ) : (
              <input
                id="profile-name"
                type="text"
                value={profile.name}
                readOnly
                aria-readonly="true"
                className={readOnlyInputClassName}
              />
            )}
            <FieldError id="profile-name-error" message={editing ? errors.name : undefined} />
          </div>

          <div>
            <label htmlFor="profile-email" className={labelClassName}>
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={profile.email}
              readOnly
              aria-readonly="true"
              aria-describedby="profile-email-help"
              className={readOnlyInputClassName}
            />
            <p id="profile-email-help" className="mt-1.5 text-xs text-slate-500">
              Email cannot be changed.
            </p>
          </div>
        </div>

        <div className="mt-5">
          {editing ? (
            <>
              <AvatarUpload
                id="profile-avatar"
                value={draft.avatar || null}
                onChange={handleAvatarChange}
                label="Avatar"
                required
                disabled={saving}
              />
              <FieldError id="profile-avatar-error" message={errors.avatar} />
            </>
          ) : (
            <div>
              <p className={labelClassName}>Avatar</p>
              <div className="flex items-center gap-4">
                {profile.avatar ? (
                  <img
                    src={profile.avatar}
                    alt="Profile avatar"
                    className="h-24 w-24 rounded-full border border-slate-200 object-cover shadow-sm"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-red-50 text-xl font-bold text-red-700 ring-1 ring-red-100"
                  >
                    {getInitials(profile.name, profile.email)}
                  </span>
                )}
                <p className="text-sm text-slate-500">
                  {profile.avatar
                    ? "Your uploaded profile photo."
                    : "No avatar uploaded yet."}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            {editing ? (
              <BloodGroupSelect
                id="profile-blood-group"
                value={draft.bloodGroup}
                onChange={(value) => updateDraft("bloodGroup", value)}
                disabled={saving}
                required
                error={errors.bloodGroup}
              />
            ) : (
              <>
                <label htmlFor="profile-blood-group" className={labelClassName}>
                  Blood Group
                </label>
                <input
                  id="profile-blood-group"
                  type="text"
                  value={profile.bloodGroup}
                  readOnly
                  aria-readonly="true"
                  className={readOnlyInputClassName}
                />
              </>
            )}
          </div>

          <div>
            {editing ? (
              <>
                <DistrictSelect
                  id="profile-district"
                  value={draft.district}
                  onChange={handleDistrictChange}
                  disabled={saving}
                  required
                />
                <FieldError id="profile-district-error" message={errors.district} />
              </>
            ) : (
              <>
                <label htmlFor="profile-district" className={labelClassName}>
                  District
                </label>
                <input
                  id="profile-district"
                  type="text"
                  value={profile.district}
                  readOnly
                  aria-readonly="true"
                  className={readOnlyInputClassName}
                />
              </>
            )}
          </div>

          <div>
            {editing ? (
              <>
                <UpazilaSelect
                  id="profile-upazila"
                  district={draft.district}
                  value={draft.upazila}
                  onChange={(value) => updateDraft("upazila", value)}
                  disabled={saving}
                  required
                />
                <FieldError id="profile-upazila-error" message={errors.upazila} />
              </>
            ) : (
              <>
                <label htmlFor="profile-upazila" className={labelClassName}>
                  Upazila
                </label>
                <input
                  id="profile-upazila"
                  type="text"
                  value={profile.upazila}
                  readOnly
                  aria-readonly="true"
                  className={readOnlyInputClassName}
                />
              </>
            )}
          </div>
        </div>
      </form>
    </main>
  );
}
