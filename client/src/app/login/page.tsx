import type { Metadata } from "next";
import LoginForm from "../../components/auth/login-form";

export const metadata: Metadata = {
  title: "Login | Blood Donation",
  description: "Sign in to your Blood Donation account.",
};

export default function LoginPage() {
  return (
    <main className="bg-linear-to-b from-slate-50 via-white to-rose-50 py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-lg px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">
            Blood Donation
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Login to your account
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base leading-7 text-slate-600">
            Sign in to continue supporting donors and patients in your
            community.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}



