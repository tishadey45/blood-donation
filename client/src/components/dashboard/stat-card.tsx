import type { ReactNode } from "react";

export interface DashboardStatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  iconClassName?: string;
}

export default function DashboardStatCard({
  title,
  value,
  icon,
  iconClassName = "bg-red-50 text-red-700",
}: DashboardStatCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        </div>
        <span
          aria-hidden="true"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-bold ${iconClassName}`}
        >
          {icon}
        </span>
      </div>
    </article>
  );
}
