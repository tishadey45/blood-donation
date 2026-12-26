import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthProvider } from "../components/auth/auth-provider";
import SiteChrome from "../components/layout/site-chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blood Donation",
  description: "Blood donation platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
            <SiteChrome>{children}</SiteChrome>
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
