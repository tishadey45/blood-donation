export type DashboardRole = "ADMIN" | "DONOR" | "VOLUNTEER";

export type DashboardIcon = "dashboard" | "users" | "create" | "profile" | "requests" | "home" | "funding";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: DashboardIcon;
  roles: readonly DashboardRole[];
}

const DASHBOARD_NAV_ITEMS: readonly DashboardNavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "dashboard",
    roles: ["ADMIN", "DONOR", "VOLUNTEER"],
  },
  {
    label: "All Users",
    href: "/dashboard/all-users",
    icon: "users",
    roles: ["ADMIN"],
  },
  {
    label: "All Blood Donation Requests",
    href: "/dashboard/all-blood-donation-request",
    icon: "requests",
    roles: ["ADMIN", "VOLUNTEER"],
  },
  {
    label: "Funding",
    href: "/dashboard/funding",
    icon: "funding",
    roles: ["ADMIN", "DONOR", "VOLUNTEER"],
  },
  {
    label: "Profile",
    href: "/dashboard/profile",
    icon: "profile",
    roles: ["ADMIN", "DONOR", "VOLUNTEER"],
  },
  {
    label: "Create Donation Request",
    href: "/dashboard/create-donation-request",
    icon: "create",
    roles: ["DONOR"],
  },
  {
    label: "My Donation Requests",
    href: "/dashboard/my-donation-requests",
    icon: "requests",
    roles: ["DONOR"],
  },
];

export function getDashboardNavItems(role: DashboardRole): DashboardNavItem[] {
  return DASHBOARD_NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function isDashboardNavActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
