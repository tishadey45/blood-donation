import type { Metadata } from "next";
import ProfileForm from "../../../components/profile/profile-form";

export const metadata: Metadata = {
  title: "Profile | Blood Donation",
  description: "View and update your Blood Donation profile.",
};

export default function ProfilePage() {
  return <ProfileForm />;
}
