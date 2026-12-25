import locationsData from '../data/bangladesh-locations.json' with { type: 'json' };

export interface UpazilaLocation {
  id: string;
  name: string;
  bnName: string;
}

export interface DistrictLocation {
  id: string;
  name: string;
  bnName: string;
  upazilas: UpazilaLocation[];
}

interface BangladeshLocationsData {
  source?: Record<string, unknown>;
  districts: DistrictLocation[];
}

const data = locationsData as unknown as BangladeshLocationsData;

function normalizeLocationName(value: string): string {
  return value.trim().toLowerCase();
}

const districtIndex = new Map<string, DistrictLocation>();

for (const district of data.districts) {
  districtIndex.set(normalizeLocationName(district.name), district);
  if (district.bnName) {
    districtIndex.set(normalizeLocationName(district.bnName), district);
  }
}

function cloneDistrict(district: DistrictLocation): DistrictLocation {
  return {
    id: district.id,
    name: district.name,
    bnName: district.bnName,
    upazilas: district.upazilas.map((upazila) => ({ ...upazila })),
  };
}

export function getDistricts(): DistrictLocation[] {
  return data.districts.map(cloneDistrict);
}

export function getUpazilasByDistrict(district: string): UpazilaLocation[] {
  if (!district || !district.trim()) {
    return [];
  }

  const found = districtIndex.get(normalizeLocationName(district));
  if (!found) {
    return [];
  }

  return found.upazilas.map((upazila) => ({ ...upazila }));
}

export function isValidDistrict(district: string): boolean {
  if (!district || !district.trim()) {
    return false;
  }
  return districtIndex.has(normalizeLocationName(district));
}

export function isValidDistrictUpazila(district: string, upazila: string): boolean {
  if (!district || !upazila || !district.trim() || !upazila.trim()) {
    return false;
  }

  const found = districtIndex.get(normalizeLocationName(district));
  if (!found) {
    return false;
  }

  const normalizedUpazila = normalizeLocationName(upazila);
  return found.upazilas.some(
    (item) =>
      normalizeLocationName(item.name) === normalizedUpazila ||
      normalizeLocationName(item.bnName) === normalizedUpazila,
  );
}

export function getCanonicalDistrictName(district: string): string | null {
  if (!district || !district.trim()) {
    return null;
  }

  return districtIndex.get(normalizeLocationName(district))?.name ?? null;
}

export function getCanonicalUpazilaName(
  district: string,
  upazila: string,
): string | null {
  if (!district || !upazila || !district.trim() || !upazila.trim()) {
    return null;
  }

  const found = districtIndex.get(normalizeLocationName(district));
  if (!found) {
    return null;
  }

  const normalizedUpazila = normalizeLocationName(upazila);
  return (
    found.upazilas.find(
      (item) =>
        normalizeLocationName(item.name) === normalizedUpazila ||
        normalizeLocationName(item.bnName) === normalizedUpazila,
    )?.name ?? null
  );
}
