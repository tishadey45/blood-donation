"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ApiError,
  getAuthSession,
  loginWithEmail,
  signOut,
  type AuthUser,
} from "../../lib/api";
import {
  validateLogin,
  type LoginErrors,
  type LoginField,
} from "../../lib/login-validation";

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

function handleLoginError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Unable to sign in. Please try again.";
  }

  if (error.status === 0 || error.code === "NETWORK_ERROR") {
    return "Unable to reach the server. Please check your connection and try again.";
  }

  if (
    error.status === 401 ||
    error.code === "INVALID_EMAIL_OR_PASSWORD" ||
    error.code === "INVALID_PASSWORD"
  ) {
    return "Invalid email or password.";
  }

  if (error.status === 429) {
    return "Too many login attempts. Please wait a moment and try again.";
  }

  if (error.status === 403) {
    return "Your account cannot sign in right now. Please contact support.";
  }

  if (error.status >= 500) {
    return "Unable to sign in right now. Please try again later.";
  }

  return "Unable to sign in. Please check your details and try again.";
}

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [donorSession, setDonorSession] = useState<AuthUser | null>(null);

  const busy = submitting || redirecting;

  function clearFieldError(field: LoginField) {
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const validationErrors = validateLogin({ email, password });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setErrors({});
    let loginSucceeded = false;

    try {
      await loginWithEmail({
        email: email.trim().toLowerCase(),
        password,
      });
      loginSucceeded = true;

      const session = await getAuthSession();
      if (!session) {
        await signOut().catch(() => undefined);
        setFormError(
          "Login succeeded, but we could not confirm your session. Please try again.",
        );
        return;
      }

      if (session.user.status !== "ACTIVE") {
        await signOut().catch(() => undefined);
        setFormError("Your account is blocked. Please contact support.");
        return;
      }

      if (session.user.role === "ADMIN" || session.user.role === "VOLUNTEER") {
        setRedirecting(true);
        router.replace("/dashboard");
        return;
      }

      if (session.user.role === "DONOR") {
        setDonorSession(session.user);
        return;
      }

      await signOut().catch(() => undefined);
      setFormError(
        "Your account role is not supported for dashboard access. Please contact support.",
      );
    } catch (error) {
      if (loginSucceeded) {
        await signOut().catch(() => undefined);
      }
      setFormError(handleLoginError(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (donorSession) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8"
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
          You are signed in
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-600">
          Welcome back,{" "}
          <span className="font-semibold text-slate-900">{donorSession.email}</span>.
          Your donor account is active, but a dedicated donor dashboard page is not
          available yet.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex min-h-11 items-center justify-center rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold tracking-tight text-slate-900">
        Welcome back
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Enter your email and password to access your account.
      </p>

      {formError ? (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label htmlFor="login-email" className={labelClassName}>
            Email <span aria-hidden="true" className="text-red-700">*</span>
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError("email");
            }}
            disabled={busy}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            placeholder="you@example.com"
            className={inputClassName}
          />
          <FieldError id="login-email-error" message={errors.email} />
        </div>

        <div>
          <label htmlFor="login-password" className={labelClassName}>
            Password <span aria-hidden="true" className="text-red-700">*</span>
          </label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
              disabled={busy}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              placeholder="Enter your password"
              className={`${inputClassName} pr-16`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              disabled={busy}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              aria-controls="login-password"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <FieldError id="login-password-error" message={errors.password} />
        </div>

        <button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-red-400 motion-reduce:transition-none"
        >
          {busy ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
              />
              {redirecting ? "Redirecting..." : "Signing in..."}
            </>
          ) : (
            "Login"
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-red-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
        >
          Register
        </Link>
      </p>
    </div>
  );
}
