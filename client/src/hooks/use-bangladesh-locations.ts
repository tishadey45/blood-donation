"use client";

import { useCallback, useEffect, useState } from "react";
import { loadBangladeshLocations } from "../lib/bangladesh-locations";
import type { DistrictLocation } from "../lib/api";

export function useBangladeshLocations() {
  const [districts, setDistricts] = useState<DistrictLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestKey, setRequestKey] = useState(0);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setRequestKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let active = true;

    loadBangladeshLocations(requestKey > 0)
      .then((data) => {
        if (!active) {
          return;
        }
        setDistricts(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setError("Unable to load districts. Please try again.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestKey]);

  return { districts, loading, error, retry };
}
