"use client";

import Link from "next/link";
import { useAuth } from "../../../components/auth/auth-provider";
import AdminAllUsers from "../../../components/admin/admin-all-users";
import { canAccessAdminUsers } from "../../../lib/admin-user-permissions";

export default function AllUsersPage() {
  const { session, loading } = useAuth();

  if (loading || !session) {
    return (
      <main>
        <div
          role="status"
          className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">Loading...</p>
        </div>
      </main>
    );
  }

  if (!canAccessAdminUsers(session.user)) {
    return (
      <main>
        <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold tracking-tight text-[#101E32]">
            Admin access required
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Only active admin accounts can view and manage users.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#276EF1] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1f5bd0]"
          >
            Back to Dashboard
          </Link>
        </section>
      </main>
    );
  }

  return <AdminAllUsers session={session} />;
}
