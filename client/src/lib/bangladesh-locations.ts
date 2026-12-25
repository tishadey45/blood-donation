import { getLocations } from "./api";
import type { DistrictLocation } from "./api";

let locationsPromise: Promise<DistrictLocation[]> | null = null;

export function loadBangladeshLocations(force = false): Promise<DistrictLocation[]> {
  if (force) {
    locationsPromise = null;
  }

  if (!locationsPromise) {
    locationsPromise = getLocations().catch((error: unknown) => {
      locationsPromise = null;
      throw error;
    });
  }

  return locationsPromise;
}
