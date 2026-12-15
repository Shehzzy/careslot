import { useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Phone, CheckCircle2, UserX, XCircle } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { PageTitle, Badge, StatCard } from '../../components/ui/Misc';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { localDate, formatDate, capitalize } from '../../lib/format';
import { STATUS_TONE, time12 } from '../../lib/status';

/** The doctor's day: appointments in time order, with outcome recording. */
export default function Today() {
  const [date, setDate] = useState(localDate());
  const state = useFetch(() => api.get('/appointments/doctor', { date }), [date]);
  const [acting, setActing] = useState(null); // { appt, status }
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const shift = (n) => setDate(localDate(n, new Date(`${date}T12:00`)));

  const submit = async () => {
    setBusy(true);
    try {
      await api.patch(`/appointments/${acting.appt._id}/status`, { status: acting.status, doctorNotes: notes });
      toast.success(`Marked ${acting.status}`);
      setActing(null);
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const list = state.data?.appointments || [];
  const active = list.filter((a) => a.status !== 'cancelled');
  const isPastOrToday = date <= localDate();

  return (
    <>
      <PageTitle title={state.data ? `Good day, ${state.data.doctor.name}` : 'Schedule'} subtitle="Your appointments and outcomes" />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => shift(-1)} aria-label="Previous day" className="grid size-10 place-items-center rounded-lg border border-slate-300 bg-white hover:bg-slate-50"><ChevronLeft className="size-4" /></button>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
        <button type="button" onClick={() => shift(1)} aria-label="Next day" className="grid size-10 place-items-center rounded-lg border border-slate-300 bg-white hover:bg-slate-50"><ChevronRight className="size-4" /></button>
        {date !== localDate() && <Button variant="ghost" size="sm" onClick={() => setDate(localDate())}>Today</Button>}
        <span className="ml-2 font-semibold text-slate-800">{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      </div>

      {state.data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard icon={CalendarDays} label="Appointments this day" value={active.length} />
          <StatCard icon={CheckCircle2} label="Completed" value={list.filter((a) => a.status === 'completed').length} tone="green" />
          <StatCard icon={CalendarDays} label="Upcoming (all days)" value={state.data.upcoming} tone="blue" />
        </div>
      )}

      {state.loading && !state.data ? <PageLoader /> : state.error ? <ErrorState error={state.error} onRetry={state.reload} /> : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No appointments on this day" />
      ) : (
        <ol className="space-y-3">
          {list.map((a) => (
            <li key={a._id} className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 sm:flex-row sm:items-center ${a.status === 'cancelled' ? 'border-slate-100 opacity-60' : 'border-slate-200'}`}>
              <span className="w-24 shrink-0 text-lg font-bold text-brand-700">{time12(a.time)}</span>
              <div className="flex-1">
                <p className="font-semibold text-slate-900">{a.patientName}</p>
                <p className="text-sm text-slate-600">{a.reason}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Phone className="size-3" /> <a href={`tel:${a.patientPhone}`} className="hover:underline">{a.patientPhone}</a> · Ref {a.reference}</p>
                {a.doctorNotes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">{a.doctorNotes}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={STATUS_TONE[a.status]}>{capitalize(a.status)}</Badge>
                {a.status === 'booked' && (
                  <>
                    {isPastOrToday && <Button size="sm" onClick={() => { setNotes(''); setActing({ appt: a, status: 'completed' }); }}><CheckCircle2 className="size-4" /> Complete</Button>}
                    {isPastOrToday && <Button size="sm" variant="outline" onClick={() => { setNotes(''); setActing({ appt: a, status: 'no-show' }); }}><UserX className="size-4" /> No-show</Button>}
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => { setNotes(''); setActing({ appt: a, status: 'cancelled' }); }}><XCircle className="size-4" /> Cancel</Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      <Modal
        open={!!acting}
        onClose={() => setActing(null)}
        title={acting ? `Mark as ${acting.status}` : ''}
        footer={<><Button variant="ghost" onClick={() => setActing(null)}>Back</Button><Button loading={busy} variant={acting?.status === 'cancelled' ? 'danger' : 'primary'} onClick={submit}>Confirm</Button></>}
      >
        {acting && (
          <div className="space-y-3">
            <p className="text-slate-600">{acting.appt.patientName} · {time12(acting.appt.time)}</p>
            <label htmlFor="notes" className="block text-sm font-medium text-slate-700">{acting.status === 'completed' ? 'Consultation notes (visible to the patient)' : 'Note (optional)'}</label>
            <textarea id="notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
          </div>
        )}
      </Modal>
    </>
  );
}
