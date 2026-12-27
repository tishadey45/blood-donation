import type { PublicDonor } from "../../lib/api";
import {
  getDonorInitials,
  getSafeDonorAvatarUrl,
} from "../../lib/donor-search";

export interface DonorCardProps {
  donor: PublicDonor;
}

export default function DonorCard({ donor }: DonorCardProps) {
  const avatarUrl = getSafeDonorAvatarUrl(donor.avatar);
  const initials = getDonorInitials(donor.name);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-lg hover:shadow-red-900/5 motion-reduce:transform-none motion-reduce:transition-none">
      <div className="flex items-start gap-4">
        <span
          role="img"
          aria-label={`${donor.name} avatar`}
          className="inline-flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 bg-cover bg-center text-sm font-bold text-white"
          style={
            avatarUrl
              ? { backgroundImage: `url(${JSON.stringify(avatarUrl)})` }
              : undefined
          }
        >
          {avatarUrl ? null : initials}
        </span>

        <div className="min-w-0 pt-1">
          <h2 className="break-words text-lg font-bold tracking-tight text-slate-900">
            {donor.name}
          </h2>
        </div>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-sm">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Blood Group
          </dt>
          <dd className="mt-1">
            <span className="inline-flex rounded-md bg-red-50 px-2.5 py-1 text-sm font-bold text-red-700 ring-1 ring-inset ring-red-100">
              {donor.bloodGroup}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            District
          </dt>
          <dd className="mt-1 font-medium text-slate-800">{donor.district}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Upazila
          </dt>
          <dd className="mt-1 font-medium text-slate-800">{donor.upazila}</dd>
        </div>
      </dl>
    </article>
  );
}
