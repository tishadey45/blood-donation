"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ApiError,
  deleteDonationRequest,
  updateDonationRequestStatus,
  type DonationRequest,
} from "../../lib/api";
import {
  canEditOrDeleteDonationRequest,
  canUpdateDonationRequestStatusForUser,
  type DonationRequestUser,
} from "../../lib/donation-request-permissions";
import { formatDate, formatTime } from "../../lib/format";
import DeleteRequestModal from "./delete-request-modal";
import StatusBadge from "./status-badge";

export interface DonationRequestTableProps {
  requests: DonationRequest[];
  user: DonationRequestUser;
  token: string;
  onRefresh: () => Promise<void> | void;
  showRequester?: boolean;
}

interface Feedback {
  type: "success" | "error";
  message: string;
}

function getActionError(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback;
  }

  if (error.status === 401 || error.status === 403) {
    return "You do not have permission to perform this action.";
  }
  if (error.status === 404) {
    return "This donation request is no longer available or is not assigned to you.";
  }
  if (error.status === 409 || error.code === "INVALID_STATE_TRANSITION") {
    return "This request can no longer be updated because its status changed.";
  }
  if (error.status === 0 || error.code === "NETWORK_ERROR") {
    return "Unable to reach the server. Please check your connection and try again.";
  }
  if (error.status >= 500) {
    return "Unable to complete this action right now. Please try again later.";
  }

  return fallback;
}

function renderDonorInfo(request: DonationRequest): ReactNode {
  if (request.donatedByName || request.donatedByEmail) {
    return (
      <div className="min-w-0">
        {request.donatedByName ? (
          <p className="break-words font-medium text-slate-800">
            {request.donatedByName}
          </p>
        ) : null}
        {request.donatedByEmail ? (
          <p className="break-all text-xs text-slate-500">
            {request.donatedByEmail}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <span className="text-slate-500">
      {request.status === "pending" ? "Not assigned yet" : "Not available"}
    </span>
  );
}

export default function DonationRequestTable({
  requests,
  user,
  token,
  onRefresh,
  showRequester = false,
}: DonationRequestTableProps) {
  const [selectedForDelete, setSelectedForDelete] = useState<DonationRequest | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  async function handleStatusUpdate(
    request: DonationRequest,
    status: "done" | "canceled",
  ) {
    if (updatingKey) {
      return;
    }

    const actionKey = `${request.id}:${status}`;
    setUpdatingKey(actionKey);
    setFeedback(null);

    try {
      await updateDonationRequestStatus(token, request.id, status);
      setFeedback({
        type: "success",
        message:
          status === "done"
            ? "Donation request marked as done."
            : "Donation request canceled.",
      });
      await Promise.resolve(onRefresh()).catch(() => undefined);
    } catch (error) {
      setFeedback({
        type: "error",
        message: getActionError(
          error,
          "Unable to update the donation request status. Please try again.",
        ),
      });
    } finally {
      setUpdatingKey(null);
    }
  }

  function openDeleteModal(request: DonationRequest) {
    setDeleteError(null);
    setSelectedForDelete(request);
  }

  function closeDeleteModal() {
    if (deleting) {
      return;
    }
    setSelectedForDelete(null);
    setDeleteError(null);
  }

  async function confirmDelete() {
    if (!selectedForDelete || deleting) {
      return;
    }

    setDeleting(true);
    setDeleteError(null);

    try {
      const recipientName = selectedForDelete.recipientName;
      await deleteDonationRequest(token, selectedForDelete.id);
      setSelectedForDelete(null);
      setFeedback({
        type: "success",
        message: `Donation request for ${recipientName} was deleted.`,
      });
      await Promise.resolve(onRefresh()).catch(() => undefined);
    } catch (error) {
      setDeleteError(
        getActionError(
          error,
          "Unable to delete the donation request. Please try again.",
        ),
      );
    } finally {
      setDeleting(false);
    }
  }

  function renderActions(request: DonationRequest): ReactNode {
    const canModify = canEditOrDeleteDonationRequest(request, user);
    const canUpdateStatus = canUpdateDonationRequestStatusForUser(request, user);
    const isUpdating = updatingKey !== null;

    return (
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/donation-requests/${request.id}`}
          className="inline-flex min-h-8 items-center justify-center rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
        >
          View
        </Link>

        {canModify ? (
          <>
            <Link
              href={`/dashboard/donation-requests/${request.id}/edit`}
              className="inline-flex min-h-8 items-center justify-center rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={() => openDeleteModal(request)}
              disabled={isUpdating || deleting}
              className="inline-flex min-h-8 items-center justify-center rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              Delete
            </button>
          </>
        ) : null}

        {canUpdateStatus ? (
          <>
            <button
              type="button"
              onClick={() => void handleStatusUpdate(request, "done")}
              disabled={isUpdating}
              className="inline-flex min-h-8 items-center justify-center rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              {updatingKey === `${request.id}:done` ? "Updating..." : "Done"}
            </button>
            <button
              type="button"
              onClick={() => void handleStatusUpdate(request, "canceled")}
              disabled={isUpdating}
              className="inline-flex min-h-8 items-center justify-center rounded-md border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
            >
              {updatingKey === `${request.id}:canceled`
                ? "Updating..."
                : "Cancel"}
            </button>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {feedback ? (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mb-4 rounded-lg border px-4 py-3 text-sm leading-6 ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.message}
        </p>
      ) : null}

      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Recipient
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Location
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Donation Date &amp; Time
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Blood Group
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Donor Information
              </th>
              {showRequester ? (
                <th scope="col" className="px-4 py-3 font-semibold">
                  Requester
                </th>
              ) : null}
              <th scope="col" className="px-4 py-3 font-semibold">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 align-top">
            {requests.map((request) => (
              <tr key={request.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-4">
                  <p className="font-semibold text-slate-900">
                    {request.recipientName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {request.hospitalName}
                  </p>
                </td>
                <td className="px-4 py-4 text-slate-700">
                  <p>{request.recipientDistrict}</p>
                  <p className="text-xs text-slate-500">
                    {request.recipientUpazila}
                  </p>
                </td>
                <td className="px-4 py-4 text-slate-700">
                  <p>{formatDate(request.donationDate)}</p>
                  <p className="text-xs text-slate-500">
                    {formatTime(request.donationTime)}
                  </p>
                </td>
                <td className="px-4 py-4">
                  <span className="inline-flex rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-100">
                    {request.bloodGroup}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <StatusBadge status={request.status} />
                </td>
                <td className="max-w-56 px-4 py-4 text-sm text-slate-700">
                  {renderDonorInfo(request)}
                </td>
                {showRequester ? (
                  <td className="max-w-56 px-4 py-4 text-sm text-slate-700">
                    <div className="min-w-0">
                      <p className="break-words font-medium text-slate-800">
                        {request.requesterName || "Not available"}
                      </p>
                      {request.requesterEmail ? (
                        <p className="break-all text-xs text-slate-500">
                          {request.requesterEmail}
                        </p>
                      ) : null}
                    </div>
                  </td>
                ) : null}
                <td className="px-4 py-4">{renderActions(request)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-4 lg:hidden">
        {requests.map((request) => (
          <li
            key={request.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  {request.recipientName}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {request.hospitalName}
                </p>
              </div>
              <StatusBadge status={request.status} />
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Location
                </dt>
                <dd className="mt-1 text-slate-700">
                  {request.recipientDistrict}, {request.recipientUpazila}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Donation Date &amp; Time
                </dt>
                <dd className="mt-1 text-slate-700">
                  {formatDate(request.donationDate)} ·{" "}
                  {formatTime(request.donationTime)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Blood Group
                </dt>
                <dd className="mt-1">
                  <span className="inline-flex rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-100">
                    {request.bloodGroup}
                  </span>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Donor Information
                </dt>
                <dd className="mt-1 text-slate-700">
                  {renderDonorInfo(request)}
                </dd>
              </div>
              {showRequester ? (
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Requester
                  </dt>
                  <dd className="mt-1 text-slate-700">
                    <p className="break-words font-medium text-slate-800">
                      {request.requesterName || "Not available"}
                    </p>
                    {request.requesterEmail ? (
                      <p className="break-all text-xs text-slate-500">
                        {request.requesterEmail}
                      </p>
                    ) : null}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-4 border-t border-slate-100 pt-3">
              {renderActions(request)}
            </div>
          </li>
        ))}
      </ul>

      {selectedForDelete ? (
        <DeleteRequestModal
          request={selectedForDelete}
          loading={deleting}
          error={deleteError}
          onCancel={closeDeleteModal}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </div>
  );
}
