"use client";

import { useEffect, useId, useMemo } from "react";
import { useBangladeshLocations } from "../../hooks/use-bangladesh-locations";

export interface UpazilaSelectProps {
  id?: string;
  name?: string;
  label?: string;
  district: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

export function UpazilaSelect({
  id,
  name = "upazila",
  label = "Upazila",
  district,
  value,
  onChange,
  disabled = false,
  required = false,
  className = "",
}: UpazilaSelectProps) {
  const generatedId = useId();
  const selectId = id ?? `upazila-${generatedId}`;
  const errorId = `${selectId}-error`;
  const { districts, loading, error, retry } = useBangladeshLocations();
  const normalizedDistrict = district.trim().toLowerCase();
  const selectedDistrict = useMemo(
    () =>
      districts.find(
        (item) =>
          item.name.trim().toLowerCase() === normalizedDistrict ||
          item.bnName.trim().toLowerCase() === normalizedDistrict,
      ),
    [districts, normalizedDistrict],
  );
  const upazilas = useMemo(
    () => selectedDistrict?.upazilas ?? [],
    [selectedDistrict],
  );
  const isDisabled =
    disabled || loading || Boolean(error) || !selectedDistrict || upazilas.length === 0;

  useEffect(() => {
    if (loading || error) {
      return;
    }

    if (value && !upazilas.some((upazila) => upazila.name === value || upazila.bnName === value)) {
      onChange("");
    }
  }, [loading, error, upazilas, value, onChange]);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={selectId}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={isDisabled}
        required={required}
        aria-describedby={error ? errorId : undefined}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/30 disabled:cursor-not-allowed disabled:bg-slate-100"
      >
        <option value="">
          {!district || !selectedDistrict
            ? "Select district first"
            : loading
              ? "Loading upazilas..."
              : "Select upazila"}
        </option>
        {upazilas.map((upazila) => (
          <option key={upazila.id} value={upazila.name}>
            {upazila.name} ({upazila.bnName})
          </option>
        ))}
      </select>
      {error ? (
        <div id={errorId} className="flex items-center gap-2 text-sm text-red-700" role="alert">
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
