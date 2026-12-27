export interface DonationRequestOwnership {
  requesterId: string;
  status: string;
  donatedByUserId: string | null;
}

export interface DonationRequestUser {
  id: string;
  role: string;
}

export function canCreateDonationRequest(user: {
  role: string;
  status: string;
}): boolean {
  return user.role === "DONOR" && user.status === "ACTIVE";
}

export function canAccessSharedDonationRequests(user: {
  role: string;
  status: string;
}): boolean {
  return (
    user.status === "ACTIVE" &&
    (user.role === "ADMIN" || user.role === "VOLUNTEER")
  );
}

export function canConfirmDonationRequest(
  request: Pick<DonationRequestOwnership, "status">,
  user: { role: string; status: string },
): boolean {
  return (
    request.status === "pending" &&
    user.role === "DONOR" &&
    user.status === "ACTIVE"
  );
}

export function canUpdateDonationRequestStatus(
  request: Pick<DonationRequestOwnership, "status" | "donatedByUserId">,
  userId: string,
): boolean {
  return request.status === "inprogress" && request.donatedByUserId === userId;
}

export function canUpdateDonationRequestStatusForUser(
  request: Pick<DonationRequestOwnership, "status" | "donatedByUserId">,
  user: DonationRequestUser,
): boolean {
  if (request.status !== "inprogress") {
    return false;
  }

  if (user.role === "ADMIN" || user.role === "VOLUNTEER") {
    return true;
  }

  return user.role === "DONOR" && request.donatedByUserId === user.id;
}

export function canEditOrDeleteDonationRequest(
  request: Pick<DonationRequestOwnership, "requesterId">,
  user: DonationRequestUser,
): boolean {
  if (user.role === "ADMIN") {
    return true;
  }

  return user.role === "DONOR" && request.requesterId === user.id;
}
