"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "../auth/auth-provider";
import Footer from "./footer";
import Navbar, { type NavbarUser } from "./navbar";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { session, loading, logout } = useAuth();
  const isDashboard = pathname === "/dashboard" || pathname?.startsWith("/dashboard/");

  if (isDashboard) {
    return <>{children}</>;
  }

  const navbarUser: NavbarUser | null = session
    ? {
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image ?? null,
      }
    : null;

  return (
    <>
      <Navbar user={navbarUser} loading={loading} onLogout={logout} />
      {children}
      <Footer />
    </>
  );
}
