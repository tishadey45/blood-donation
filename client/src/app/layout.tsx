import type { Metadata } from "next";
import Footer from "../components/layout/footer";
import Navbar from "../components/layout/navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Blood Donation",
  description: "Blood donation platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
