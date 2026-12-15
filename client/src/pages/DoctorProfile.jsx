import { Link, useParams } from 'react-router-dom';
import { Briefcase, Languages, Wallet, Clock } from 'lucide-react';
import BookingWidget from '../components/booking/BookingWidget';
import { PageLoader, ErrorState } from '../components/ui/States';
import NotFound from './NotFound';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { money } from '../lib/format';
import { DAYS, time12 } from '../lib/status';

export default function DoctorProfile() {
  const { id } = useParams();
  const state = useFetch(() => api.get(`/doctors/${id}`), [id]);
  if (state.loading && !state.data) return <PageLoader />;
  if (state.error?.status === 404) return <NotFound />;
  if (state.error) return <div className="py-20"><ErrorState error={state.error} onRetry={state.reload} /></div>;
  const d = state.data.doctor;
  const byDay = [1, 2, 3, 4, 5, 6, 0].map((day) => ({ day, blocks: d.schedule.filter((b) => b.day === day) }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/doctors" className="text-sm text-slate-500 hover:text-brand-700">← All doctors</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_440px]">
        <div>
          <div className="flex flex-col gap-6 sm:flex-row">
            <img src={d.photo} alt={`Portrait of ${d.name}`} className="size-40 rounded-3xl object-cover" />
            <div>
              <p className="text-sm font-semibold tracking-wide text-brand-700 uppercase">{d.specialty}</p>
              <h1 className="mt-1 text-3xl font-bold text-slate-900">{d.name}</h1>
              <p className="mt-1 text-slate-600">{d.qualifications}</p>
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-1.5"><Briefcase className="size-4 text-brand-600" /> {d.experienceYears} years</li>
                <li className="flex items-center gap-1.5"><Wallet className="size-4 text-brand-600" /> {money(d.fee)} per visit</li>
                {d.languages?.length > 0 && <li className="flex items-center gap-1.5"><Languages className="size-4 text-brand-600" /> {d.languages.join(', ')}</li>}
              </ul>
            </div>
          </div>
          {d.bio && (
            <section className="mt-8">
              <h2 className="text-lg font-bold text-slate-900">About</h2>
              <p className="mt-2 leading-relaxed text-slate-600">{d.bio}</p>
            </section>
          )}
          <section className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Clock className="size-5 text-brand-600" /> Consultation hours</h2>
            <dl className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {byDay.map(({ day, blocks }) => (
                <div key={day} className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="font-medium text-slate-700">{DAYS[day]}</dt>
                  <dd className={blocks.length ? 'text-slate-900' : 'text-slate-400'}>{blocks.length ? blocks.map((b) => `${time12(b.start)} – ${time12(b.end)}`).join(', ') : 'Closed'}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-slate-500">{d.slotMinutes}-minute appointments · bookings open 30 days ahead</p>
          </section>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <BookingWidget doctor={d} />
        </div>
      </div>
    </div>
  );
}
