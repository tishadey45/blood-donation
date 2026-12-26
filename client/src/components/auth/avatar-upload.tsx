"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import {
  AVATAR_MAX_SIZE_BYTES,
  validateAvatarFile,
} from "../../lib/avatar-validation";
import { uploadAvatarImage } from "../../lib/imagebb";

export interface AvatarUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
}

export default function AvatarUpload({
  value,
  onChange,
  id,
  name = "avatarFile",
  label = "Avatar",
  required = false,
  disabled = false,
}: AvatarUploadProps) {
  const generatedId = useId();
  const inputId = id ?? `avatar-${generatedId}`;
  const errorId = `${inputId}-error`;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(value);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  function revokeObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  async function startUpload(file: File) {
    setUploading(true);
    setError(null);
    setUploaded(false);
    onChange(null);

    try {
      const url = await uploadAvatarImage(file);
      revokeObjectUrl();
      setPreviewUrl(url);
      setPendingFile(null);
      setUploaded(true);
      onChange(url);
    } catch (uploadError) {
      setUploaded(false);
      onChange(null);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Unable to upload avatar. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";

    if (!file) {
      return;
    }

    const validationError = validateAvatarFile(file);
    if (validationError) {
      revokeObjectUrl();
      setPreviewUrl(null);
      setPendingFile(null);
      setUploaded(false);
      setError(validationError);
      onChange(null);
      return;
    }

    revokeObjectUrl();
    const localPreviewUrl = URL.createObjectURL(file);
    objectUrlRef.current = localPreviewUrl;
    setPreviewUrl(localPreviewUrl);
    setPendingFile(file);
    setError(null);
    setUploaded(false);

    void startUpload(file);
  }

  function handleRetry() {
    if (pendingFile) {
      void startUpload(pendingFile);
    }
  }

  const isDisabled = disabled || uploading;

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-slate-700"
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-red-700">
            *
          </span>
        ) : null}
      </label>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Selected avatar preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-9 w-9 text-slate-400"
            >
              <circle cx="12" cy="8" r="4" />
              <path
                strokeLinecap="round"
                d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6"
              />
            </svg>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            ref={fileInputRef}
            id={inputId}
            name={name}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={isDisabled}
            aria-describedby={error ? errorId : undefined}
            aria-invalid={error ? true : undefined}
            className="block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-sm text-slate-700 file:mr-4 file:cursor-pointer file:border-0 file:bg-red-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-red-700 hover:file:bg-red-100 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/30 disabled:cursor-not-allowed disabled:bg-slate-100"
          />
          <p className="text-xs leading-5 text-slate-500">
            Upload a JPG, PNG, or WebP image. Maximum size:{" "}
            {AVATAR_MAX_SIZE_BYTES / (1024 * 1024)} MB.
          </p>

          <div aria-live="polite" className="text-sm">
            {uploading ? (
              <p className="flex items-center gap-2 font-medium text-slate-700">
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-red-600 motion-reduce:animate-none"
                />
                Uploading avatar...
              </p>
            ) : uploaded ? (
              <p className="font-medium text-emerald-700">
                Avatar uploaded successfully.
              </p>
            ) : null}
          </div>

          {error ? (
            <div
              id={errorId}
              role="alert"
              className="flex flex-wrap items-center gap-2 text-sm text-red-700"
            >
              <span>{error}</span>
              {pendingFile ? (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={uploading}
                  className="font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
                >
                  Retry upload
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
