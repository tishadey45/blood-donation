import type { FundingRecord } from "../../lib/api";
import { formatCurrencyBDT, formatDate } from "../../lib/format";

export interface FundingTableProps {
  records: FundingRecord[];
}

export default function FundingTable({ records }: FundingTableProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-slate-700"
                >
                  User Name
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-slate-700"
                >
                  Fund Amount
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 font-semibold text-slate-700"
                >
                  Funding Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((record) => (
                <tr
                  key={record.id}
                  className="transition-colors hover:bg-slate-50/70 motion-reduce:transition-none"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {record.userName}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                    {formatCurrencyBDT(record.amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                    {formatDate(record.date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ul className="grid gap-4 md:hidden">
        {records.map((record) => (
          <li
            key={record.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  User Name
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {record.userName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fund Amount
                </dt>
                <dd className="mt-1 font-bold text-red-700">
                  {formatCurrencyBDT(record.amount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Funding Date
                </dt>
                <dd className="mt-1 text-slate-700">
                  {formatDate(record.date)}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
