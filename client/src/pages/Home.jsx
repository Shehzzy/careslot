import { Link } from 'react-router-dom';
import { Search, CalendarCheck, ShieldCheck, Clock, HeartPulse, Baby, Bone, Sparkles, Stethoscope, Activity } from 'lucide-react';
import Button from '../components/ui/Button';
import DoctorCard from '../components/booking/DoctorCard';
import { ErrorState } from '../components/ui/States';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';

const ICONS = { Cardiology: HeartPulse, Paediatrics: Baby, Orthopaedics: Bone, Dermatology: Sparkles, 'General Medicine': Stethoscope, Gynaecology: Activity };

export default function Home() {
  const docs = useFetch(() => api.get('/doctors'), []);
  const specs = useFetch(() => api.get('/doctors/specialties'), []);

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-sky-50">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100">
              <span className="size-2 rounded-full bg-brand-500" /> Real-time availability
            </p>
            <h1 className="mt-5 text-4xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              See the right doctor, <span className="text-brand-600">on your time.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-600">Browse specialists, see live open slots and book a confirmed appointment in under a minute. No phone queues.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/doctors" size="lg"><Search className="size-5" /> Find a doctor</Button>
              <Button to="/register" size="lg" variant="outline">Create patient account</Button>
            </div>
          </div>
          <div className="relative">
            <img src="https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=1100&q=70" alt="Doctor consulting a patient" className="aspect-[4/3.4] w-full rounded-3xl object-cover shadow-2xl" />
            <div className="absolute -bottom-6 left-6 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-xl">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-600 text-white"><CalendarCheck className="size-6" /></span>
              <span><span className="block text-sm font-bold text-slate-900">Instant confirmation</span><span className="text-xs text-slate-500">No double bookings, guaranteed</span></span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="spec-title">
        <h2 id="spec-title" className="text-2xl font-bold text-slate-900">Browse by specialty</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(specs.data?.specialties || []).map((s) => {
            const Icon = ICONS[s.name] || Stethoscope;
            return (
              <li key={s.name}>
                <Link to={`/doctors?specialty=${encodeURIComponent(s.name)}`} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 p-5 text-center transition hover:border-brand-300 hover:bg-brand-50">
                  <Icon className="size-8 text-brand-600" aria-hidden="true" />
                  <span className="font-semibold text-slate-900">{s.name}</span>
                  <span className="text-xs text-slate-500">{s.count} doctor{s.count > 1 ? 's' : ''}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-slate-50 py-16" aria-labelledby="how-title">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="how-title" className="text-center text-2xl font-bold text-slate-900">How it works</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              [Search, 'Find a doctor', 'Filter by specialty and compare experience, fees and consultation days.'],
              [Clock, 'Pick a live slot', 'See real availability. Taken slots disappear instantly.'],
              [ShieldCheck, 'Get confirmed', 'Your booking is saved with a reference, and you can cancel up to 2 hours before.'],
            ].map(([Icon, t, d], i) => (
              <li key={t} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <span className="grid size-12 place-items-center rounded-xl bg-brand-600 text-white"><Icon className="size-6" /></span>
                <h3 className="mt-4 font-bold text-slate-900">{i + 1}. {t}</h3>
                <p className="mt-1 text-slate-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="doc-title">
        <div className="flex items-end justify-between">
          <h2 id="doc-title" className="text-2xl font-bold text-slate-900">Our doctors</h2>
          <Link to="/doctors" className="text-sm font-semibold text-brand-700 hover:underline">See all →</Link>
        </div>
        <div className="mt-6">
          {docs.error ? <ErrorState error={docs.error} onRetry={docs.reload} /> : (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(docs.data?.doctors || []).slice(0, 6).map((d) => <li key={d._id}><DoctorCard doctor={d} /></li>)}
              {docs.loading && Array.from({ length: 3 }, (_, i) => <li key={i} className="h-60 animate-pulse rounded-2xl bg-slate-100" />)}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
