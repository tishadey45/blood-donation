export type DashboardView = "admin" | "donor" | "volunteer" | "unauthorized";

export function resolveDashboardView(
  role: string | null | undefined,
  status: string | null | undefined,
): DashboardView {
  if (status !== "ACTIVE") {
    return "unauthorized";
  }

  if (role === "ADMIN") {
    return "admin";
  }
  if (role === "DONOR") {
    return "donor";
  }
  if (role === "VOLUNTEER") {
    return "volunteer";
  }

  return "unauthorized";
}
