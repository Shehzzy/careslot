import { useSearchParams } from 'react-router-dom';
import { Search, UserX } from 'lucide-react';
import DoctorCard from '../components/booking/DoctorCard';
import { ErrorState, EmptyState } from '../components/ui/States';
import { useFetch } from '../hooks/useFetch';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../lib/api';

export default function Doctors() {
  const [params, setParams] = useSearchParams();
  const specialty = params.get('specialty') || '';
  const q = params.get('q') || '';
  const dq = useDebounce(q, 300);
  const docs = useFetch(() => api.get('/doctors', { specialty, q: dq }), [specialty, dq]);
  const specs = useFetch(() => api.get('/doctors/specialties'), []);
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Find a doctor</h1>
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Search by name or specialty" aria-label="Search doctors" className="h-11 w-full rounded-xl border border-slate-300 pr-4 pl-10 text-base outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 sm:text-sm" />
        </div>
        <div role="group" aria-label="Filter by specialty" className="no-scrollbar flex gap-2 overflow-x-auto">
          {[{ name: '' }, ...(specs.data?.specialties || [])].map((s) => (
            <button key={s.name || 'all'} type="button" aria-pressed={specialty === s.name} onClick={() => set('specialty', s.name)} className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${specialty === s.name ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {s.name || 'All'}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8" aria-live="polite">
        {docs.error ? (
          <ErrorState error={docs.error} onRetry={docs.reload} />
        ) : docs.loading && !docs.data ? (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="h-60 animate-pulse rounded-2xl bg-slate-100" />)}</ul>
        ) : docs.data.doctors.length === 0 ? (
          <EmptyState icon={UserX} title="No doctors found" text="Try another name or specialty." />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{docs.data.doctors.map((d) => <li key={d._id}><DoctorCard doctor={d} /></li>)}</ul>
        )}
      </div>
    </div>
  );
}
