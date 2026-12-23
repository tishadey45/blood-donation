import type {
  DonationRequestDocument,
  DonationRequestResponse,
  PublicDonationRequestResponse,
} from './donation-request.types.js';

export function toDonationRequestResponse(doc: DonationRequestDocument): DonationRequestResponse {
  return {
    id: doc._id.toHexString(),
    requesterId: doc.requesterId.toHexString(),
    requesterName: doc.requesterName,
    requesterEmail: doc.requesterEmail,
    recipientName: doc.recipientName,
    recipientDistrict: doc.recipientDistrict,
    recipientUpazila: doc.recipientUpazila,
    hospitalName: doc.hospitalName,
    fullAddress: doc.fullAddress,
    bloodGroup: doc.bloodGroup,
    donationDate: doc.donationDate,
    donationTime: doc.donationTime,
    requestMessage: doc.requestMessage,
    status: doc.status,
    donatedByUserId: doc.donatedByUserId ? doc.donatedByUserId.toHexString() : null,
    donatedByName: doc.donatedByName ?? null,
    donatedByEmail: doc.donatedByEmail ?? null,
    donatedAt: doc.donatedAt ? doc.donatedAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toPublicDonationRequestResponse(
  doc: DonationRequestDocument,
): PublicDonationRequestResponse {
  return {
    id: doc._id.toHexString(),
    recipientName: doc.recipientName,
    recipientDistrict: doc.recipientDistrict,
    recipientUpazila: doc.recipientUpazila,
    bloodGroup: doc.bloodGroup,
    donationDate: doc.donationDate,
    donationTime: doc.donationTime,
  };
}
