import type { ObjectId } from 'mongodb';
import type { BloodGroup } from '../../auth/types.js';

export const DONATION_REQUEST_STATUSES = ['pending', 'inprogress', 'done', 'canceled'] as const;
export type DonationRequestStatus = (typeof DONATION_REQUEST_STATUSES)[number];

export const FINAL_DONATION_REQUEST_STATUSES = ['done', 'canceled'] as const;
export type FinalDonationRequestStatus = (typeof FINAL_DONATION_REQUEST_STATUSES)[number];

export interface DonationRequestDocument {
  _id: ObjectId;
  requesterId: ObjectId;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  donatedByUserId: ObjectId | null;
  donatedByName: string | null;
  donatedByEmail: string | null;
  donatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type NewDonationRequestDocument = Omit<DonationRequestDocument, '_id'>;

export interface DonationRequestResponse {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationRequestStatus;
  donatedByUserId: string | null;
  donatedByName: string | null;
  donatedByEmail: string | null;
  donatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDonationRequestResponse {
  id: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  bloodGroup: BloodGroup;
  donationDate: string;
  donationTime: string;
}
