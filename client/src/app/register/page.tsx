import type { Metadata } from "next";
import RegisterForm from "../../components/auth/register-form";

export const metadata: Metadata = {
  title: "Register | Blood Donation",
  description: "Create your Blood Donation donor account.",
};

export default function RegisterPage() {
  return (
    <main className="bg-gradient-to-b from-slate-50 via-white to-rose-50 py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700">
            Join the community
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Create your donor account
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Register as a blood donor and help make timely support easier to
            find in your community.
          </p>
        </div>

        <RegisterForm />
      </div>
    </main>
  );
}
