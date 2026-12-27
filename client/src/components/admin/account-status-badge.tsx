import type { AccountStatus } from "../../lib/api";

const STATUS_STYLES: Record<
  AccountStatus,
  { label: string; className: string; dotClassName: string }
> = {
  ACTIVE: {
    label: "Active",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dotClassName: "bg-emerald-500",
  },
  BLOCKED: {
    label: "Blocked",
    className: "bg-rose-50 text-rose-800 ring-rose-200",
    dotClassName: "bg-rose-500",
  },
};

export default function AccountStatusBadge({ status }: { status: AccountStatus }) {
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
