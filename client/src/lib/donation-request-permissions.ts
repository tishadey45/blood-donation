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

export function canUpdateDonationRequestStatus(
  request: Pick<DonationRequestOwnership, "status" | "donatedByUserId">,
  userId: string,
): boolean {
  return request.status === "inprogress" && request.donatedByUserId === userId;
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
