import { Link } from 'react-router-dom';
import { Briefcase, CalendarDays, Languages } from 'lucide-react';
import { money } from '../../lib/format';
import { scheduleSummary } from '../../lib/status';

export default function DoctorCard({ doctor: d }) {
  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg">
      <div className="flex gap-4">
        <img src={d.photo || 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=300&q=60'} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">{d.specialty}</p>
          <h3 className="mt-0.5 text-lg font-bold text-slate-900">
            <Link to={`/doctors/${d._id}`} className="after:absolute after:inset-0">{d.name}</Link>
          </h3>
          <p className="truncate text-sm text-slate-500">{d.qualifications}</p>
        </div>
      </div>
      <ul className="mt-4 flex-1 space-y-1.5 text-sm text-slate-600">
        <li className="flex items-center gap-2"><Briefcase className="size-4 text-slate-400" /> {d.experienceYears} years experience</li>
        <li className="flex items-center gap-2"><CalendarDays className="size-4 text-slate-400" /> {scheduleSummary(d.schedule) || 'No consultation days set'}</li>
        {d.languages?.length > 0 && <li className="flex items-center gap-2"><Languages className="size-4 text-slate-400" /> {d.languages.join(', ')}</li>}
      </ul>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-sm text-slate-500">Fee <strong className="text-slate-900">{money(d.fee)}</strong></span>
        <span className="rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">Book now</span>
      </div>
    </article>
  );
}
