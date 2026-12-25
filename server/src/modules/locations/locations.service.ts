import { getDistricts } from '../../lib/locations.js';
import type { DistrictLocation } from '../../lib/locations.js';

export function getLocations(): { districts: DistrictLocation[] } {
  return { districts: getDistricts() };
}
