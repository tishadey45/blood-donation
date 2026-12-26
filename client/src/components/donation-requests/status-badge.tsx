import type { DonationRequestStatus } from "../../lib/domain";

const STATUS_STYLES: Record<
  DonationRequestStatus,
  { label: string; className: string; dotClassName: string }
> = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    dotClassName: "bg-amber-500",
  },
  inprogress: {
    label: "In Progress",
    className: "bg-blue-50 text-blue-800 ring-blue-200",
    dotClassName: "bg-blue-500",
  },
  done: {
    label: "Done",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dotClassName: "bg-emerald-500",
  },
  canceled: {
    label: "Canceled",
    className: "bg-rose-50 text-rose-800 ring-rose-200",
    dotClassName: "bg-rose-500",
  },
};

export default function StatusBadge({ status }: { status: DonationRequestStatus }) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.className}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${style.dotClassName}`} />
      {style.label}
    </span>
  );
}
