"use client";

import { useId } from "react";
import { BLOOD_GROUPS, type BloodGroup } from "../../lib/domain";

export interface BloodGroupSelectProps {
  id?: string;
  name?: string;
  label?: string;
  value: BloodGroup | "";
  onChange: (value: BloodGroup | "") => void;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  className?: string;
}

export function BloodGroupSelect({
  id,
  name = "bloodGroup",
  label = "Blood Group",
  value,
  onChange,
  disabled = false,
  required = false,
  error,
  className = "",
}: BloodGroupSelectProps) {
  const generatedId = useId();
  const selectId = id ?? `blood-group-${generatedId}`;
  const errorId = `${selectId}-error`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-red-700">
            *
          </span>
        ) : null}
      </label>
      <select
        id={selectId}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value as BloodGroup | "")}
        disabled={disabled}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/30 disabled:cursor-not-allowed disabled:bg-slate-100"
      >
        <option value="">Select blood group</option>
        {BLOOD_GROUPS.map((group) => (
          <option key={group} value={group}>
            {group}
          </option>
        ))}
      </select>
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
