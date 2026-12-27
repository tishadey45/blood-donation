import type { UserRole } from "../../lib/api";

const ROLE_STYLES: Record<UserRole, { label: string; className: string }> = {
  ADMIN: {
    label: "Admin",
    className: "bg-[#101E32] text-white ring-[#101E32]/10",
  },
  DONOR: {
    label: "Donor",
    className: "bg-[#F5F0E5] text-[#101E32] ring-[#101E32]/10",
  },
  VOLUNTEER: {
    label: "Volunteer",
    className: "bg-[#276EF1]/10 text-[#276EF1] ring-[#276EF1]/20",
  },
};

export default function UserRoleBadge({ role }: { role: UserRole }) {
  const style = ROLE_STYLES[role];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.className}`}
    >
      {style.label}
    </span>
  );
}
