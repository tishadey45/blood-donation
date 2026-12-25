import type { ObjectId } from 'mongodb';
import type { BloodGroup } from '../../auth/types.js';

export interface PublicDonorDocument {
  _id: ObjectId;
  name: string;
  image?: string | null;
  bloodGroup: string;
  district: string;
  upazila: string;
  createdAt?: Date;
}

export interface PublicDonorResponse {
  id: string;
  name: string;
  avatar: string | null;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
}

export interface DonorSearchFilter {
  bloodGroup?: BloodGroup;
  district?: string;
  upazila?: string;
}
