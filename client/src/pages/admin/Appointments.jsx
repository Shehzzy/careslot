import { useState } from 'react';
import { CalendarX2 } from 'lucide-react';
import { PageTitle, Table, Badge, Pagination } from '../../components/ui/Misc';
import { ConfirmDialog } from '../../components/ui/Modal';
import { PageLoader, ErrorState, EmptyState } from '../../components/ui/States';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDate, capitalize, money } from '../../lib/format';
import { STATUS_TONE, time12 } from '../../lib/status';

export default function Appointments() {
  const [f, setF] = useState({ status: '', doctor: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const state = useFetch(() => api.get('/appointments', { ...f, page }), [f, page]);
  const doctors = useFetch(() => api.get('/doctors/admin/all'), []);
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setPage(1);
  };
  const ctl = 'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm';

  const cancel = async () => {
    setBusy(true);
    try {
      await api.patch(`/appointments/${cancelling._id}/status`, { status: 'cancelled' });
      toast.success('Appointment cancelled and slot released');
      state.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setCancelling(null);
    }
  };

  return (
    <>
      <PageTitle title="Appointments" subtitle="Every booking across the clinic" />
      <div className="mb-4 flex flex-wrap gap-2">
        <select value={f.status} onChange={set('status')} aria-label="Status" className={ctl}>
          <option value="">All statuses</option>
          {['booked', 'completed', 'cancelled', 'no-show'].map((s) => <option key={s} value={s}>{capitalize(s)}</option>)}
        </select>
        <select value={f.doctor} onChange={set('doctor')} aria-label="Doctor" className={ctl}>
          <option value="">All doctors</option>
          {(doctors.data?.doctors || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">From <input type="date" value={f.from} onChange={set('from')} className={ctl} /></label>
        <label className="flex items-center gap-2 text-sm text-slate-600">To <input type="date" value={f.to} onChange={set('to')} className={ctl} /></label>
      </div>
      {state.loading && !state.data ? <PageLoader /> : state.error ? <ErrorState error={state.error} onRetry={state.reload} /> : state.data.items.length === 0 ? (
        <EmptyState icon={CalendarX2} title="No appointments match these filters" />
      ) : (
        <>
          <Table head={['When', 'Patient', 'Doctor', 'Reason', 'Fee', 'Status', '']} caption="Appointments">
            {state.data.items.map((a) => (
              <tr key={a._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 whitespace-nowrap"><span className="font-medium">{formatDate(a.date)}</span><span className="block text-xs text-slate-500">{time12(a.time)}</span></td>
                <td className="px-4 py-3">{a.patientName}<span className="block text-xs text-slate-500">{a.patientPhone}</span></td>
                <td className="px-4 py-3">{a.doctor?.name}<span className="block text-xs text-slate-500">{a.doctor?.specialty}</span></td>
                <td className="max-w-56 truncate px-4 py-3 text-slate-600">{a.reason}</td>
                <td className="px-4 py-3">{money(a.fee)}</td>
                <td className="px-4 py-3"><Badge tone={STATUS_TONE[a.status]}>{capitalize(a.status)}</Badge></td>
                <td className="px-4 py-3 text-right">{a.status === 'booked' && <button type="button" onClick={() => setCancelling(a)} className="text-sm font-semibold text-red-600 hover:underline">Cancel</button>}</td>
              </tr>
            ))}
          </Table>
          <Pagination page={state.data.page} pages={state.data.pages} onChange={setPage} />
        </>
      )}
      <ConfirmDialog open={!!cancelling} onClose={() => setCancelling(null)} onConfirm={cancel} loading={busy} title="Cancel this appointment?" message={cancelling ? `${cancelling.patientName} with ${cancelling.doctor?.name} on ${formatDate(cancelling.date)} at ${time12(cancelling.time)}. Please inform the patient.` : ''} confirmLabel="Cancel appointment" />
    </>
  );
}
