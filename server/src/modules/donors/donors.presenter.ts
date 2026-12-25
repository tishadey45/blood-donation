import type { BloodGroup } from '../../auth/types.js';
import type {
  PublicDonorDocument,
  PublicDonorResponse,
} from './donors.types.js';

export function toPublicDonorResponse(
  document: PublicDonorDocument,
): PublicDonorResponse {
  return {
    id: document._id.toHexString(),
    name: document.name,
    avatar: document.image ?? null,
    bloodGroup: document.bloodGroup as BloodGroup,
    district: document.district,
    upazila: document.upazila,
  };
}
