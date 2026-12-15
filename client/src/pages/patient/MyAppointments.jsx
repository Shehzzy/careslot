import { useState } from 'react';
import { CalendarDays, CalendarPlus } from 'lucide-react';
import Button from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Misc';
import { AsyncBoundary, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDate, localDate, money, capitalize } from '../../lib/format';
import { STATUS_TONE, time12 } from '../../lib/status';

export default function MyAppointments() {
  const state = useFetch(() => api.get('/appointments/mine'), []);
  const [tab, setTab] = useState('upcoming');
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const today = localDate();

  const cancel = async () => {
    setBusy(true);
    try {
      await api.patch(`/appointments/${cancelling._id}/cancel`);
      toast.success('Appointment cancelled');
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setCancelling(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900">My appointments</h1>
        <Button to="/doctors"><CalendarPlus className="size-4" /> Book new</Button>
      </div>
      <div role="tablist" className="mt-6 flex gap-2 border-b border-slate-200">
        {['upcoming', 'past'].map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {capitalize(t)}
          </button>
        ))}
      </div>
      <div className="mt-6">
        <AsyncBoundary state={state}>
          {({ appointments }) => {
            const list = appointments
              .filter((a) => (tab === 'upcoming' ? a.status === 'booked' && a.date >= today : !(a.status === 'booked' && a.date >= today)))
              .sort((a, b) => (tab === 'upcoming' ? `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`) : `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)));
            if (!list.length) return <EmptyState icon={CalendarDays} title={tab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'} action={tab === 'upcoming' && <Button to="/doctors">Find a doctor</Button>} />;
            return (
              <ul className="space-y-4">
                {list.map((a) => (
                  <li key={a._id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 sm:flex-row sm:items-center">
                    <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                      <span className="text-xs font-semibold uppercase">{formatDate(a.date, { month: 'short' })}</span>
                      <span className="text-2xl font-bold">{Number(a.date.slice(8))}</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{a.doctor?.name} <span className="font-normal text-slate-500">· {a.doctor?.specialty}</span></p>
                      <p className="text-sm text-slate-600">{formatDate(a.date, { weekday: 'long', day: 'numeric', month: 'long' })} at {time12(a.time)}</p>
                      <p className="text-xs text-slate-500">Ref {a.reference} · {money(a.fee)} · {a.reason}</p>
                      {a.doctorNotes && a.status === 'completed' && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-600">Doctor’s note: {a.doctorNotes}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={STATUS_TONE[a.status]}>{capitalize(a.status)}</Badge>
                      {a.canCancel && <Button size="sm" variant="outline" className="text-red-600" onClick={() => setCancelling(a)}>Cancel</Button>}
                    </div>
                  </li>
                ))}
              </ul>
            );
          }}
        </AsyncBoundary>
      </div>
      <p className="mt-6 text-xs text-slate-500">Online cancellation is available up to 2 hours before your appointment.</p>
      <ConfirmDialog open={!!cancelling} onClose={() => setCancelling(null)} onConfirm={cancel} loading={busy} title="Cancel appointment?" message={cancelling ? `${cancelling.doctor?.name} on ${formatDate(cancelling.date)} at ${time12(cancelling.time)}. The slot will be released for other patients.` : ''} confirmLabel="Cancel appointment" />
    </div>
  );
}
