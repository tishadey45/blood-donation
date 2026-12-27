import type { AdminUser, UserRole } from "./api";

export type AdminUserAction =
  | "block"
  | "unblock"
  | "make-volunteer"
  | "make-admin";

export interface AdminUserActionTarget {
  id: string;
  name: string;
  role: UserRole;
  status: "ACTIVE" | "BLOCKED";
}

export function canAccessAdminUsers(user: {
  role: string;
  status: string;
}): boolean {
  return user.role === "ADMIN" && user.status === "ACTIVE";
}

export function getAvailableUserActions(
  user: Pick<AdminUser, "id" | "role" | "status"> | AdminUserActionTarget,
  currentUserId: string,
): AdminUserAction[] {
  if (user.id === currentUserId) {
    return [];
  }

  if (user.status === "BLOCKED") {
    return ["unblock"];
  }

  const actions: AdminUserAction[] = ["block"];

  if (user.role === "DONOR") {
    actions.push("make-volunteer", "make-admin");
  } else if (user.role === "VOLUNTEER") {
    actions.push("make-admin");
  }

  return actions;
}

export function getActionLabel(action: AdminUserAction): string {
  switch (action) {
    case "block":
      return "Block";
    case "unblock":
      return "Unblock";
    case "make-volunteer":
      return "Make Volunteer";
    case "make-admin":
      return "Make Admin";
  }
}
