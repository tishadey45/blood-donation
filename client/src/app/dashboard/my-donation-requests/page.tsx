import type { Metadata } from "next";
import MyDonationRequests from "../../../components/donation-requests/my-donation-requests";

export const metadata: Metadata = {
  title: "My Donation Requests | Blood Donation",
  description: "View and manage your blood donation requests.",
};

export default function MyDonationRequestsPage() {
  return <MyDonationRequests />;
}
