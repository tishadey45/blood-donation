"use client";

import { useEffect, useRef } from "react";
import type { AdminUser } from "../../lib/api";
import type { AdminUserAction } from "../../lib/admin-user-permissions";

interface ActionCopy {
  title: string;
  description: string;
  confirmLabel: string;
  tone: "danger" | "primary";
}

function getActionCopy(action: AdminUserAction, userName: string): ActionCopy {
  switch (action) {
    case "block":
      return {
        title: "Block user?",
        description: `Are you sure you want to block ${userName}? They will lose access to protected features until unblocked.`,
        confirmLabel: "Block User",
        tone: "danger",
      };
    case "unblock":
      return {
        title: "Unblock user?",
        description: `Are you sure you want to unblock ${userName}? They will regain access to protected features.`,
        confirmLabel: "Unblock User",
        tone: "primary",
      };
    case "make-volunteer":
      return {
        title: "Make Volunteer?",
        description: `Are you sure you want to make ${userName} a Volunteer?`,
        confirmLabel: "Make Volunteer",
        tone: "primary",
      };
    case "make-admin":
      return {
        title: "Make Admin?",
        description: `Are you sure you want to make ${userName} an Admin?`,
        confirmLabel: "Make Admin",
        tone: "danger",
      };
  }
}

export interface UserActionConfirmModalProps {
  user: AdminUser;
  action: AdminUserAction;
  loading: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function UserActionConfirmModal({
  user,
  action,
  loading,
  error,
  onCancel,
  onConfirm,
}: UserActionConfirmModalProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const copy = getActionCopy(action, user.name || user.email);

  useEffect(() => {
    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close confirmation dialog"
        className="absolute inset-0 bg-slate-950/60"
        onClick={() => {
          if (!loading) {
            onCancel();
          }
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-action-title"
        aria-describedby="user-action-description"
        className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <h2
          id="user-action-title"
          className="text-lg font-bold tracking-tight text-[#101E32]"
        >
          {copy.title}
        </h2>
        <p
          id="user-action-description"
          className="mt-2 text-sm leading-6 text-slate-600"
        >
          {copy.description}
        </p>

        <div className="mt-4 rounded-lg bg-[#F5F7FA] px-3 py-2 text-sm">
          <p className="font-semibold text-[#101E32]">{user.name || "Unnamed user"}</p>
          <p className="break-all text-slate-600">{user.email}</p>
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-6 text-red-800"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#276EF1] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            aria-busy={loading}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
              copy.tone === "danger"
                ? "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-600"
                : "bg-[#276EF1] hover:bg-[#1f5bd0] focus-visible:ring-[#276EF1]"
            }`}
          >
            {loading ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
                />
                Working...
              </>
            ) : (
              copy.confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
