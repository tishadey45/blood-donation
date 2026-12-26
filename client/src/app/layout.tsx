import type { Metadata } from "next";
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
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
