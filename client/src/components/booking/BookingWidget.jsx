import { useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CalendarCheck2, Clock, Loader2, CalendarX } from 'lucide-react';
import Button from '../ui/Button';
import { Textarea, Input, FormError } from '../ui/Field';
import { useFetch } from '../../hooks/useFetch';
import { useForm } from '../../hooks/useForm';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { localDate, formatDate, money } from '../../lib/format';
import { time12 } from '../../lib/status';

const DAYS_SHOWN = 14;

/**
 * 1) pick a date  2) pick an available slot (live from the server)  3) confirm.
 * The server re-validates the slot and a unique index prevents double booking.
 */
export default function BookingWidget({ doctor }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const dates = useMemo(() => Array.from({ length: DAYS_SHOWN }, (_, i) => localDate(i)), []);
  const consultDays = new Set(doctor.schedule.map((b) => b.day));
  const firstOpen = dates.find((d) => consultDays.has(new Date(`${d}T00:00`).getDay())) || dates[0];
  const [date, setDate] = useState(firstOpen);
  const [time, setTime] = useState('');
  const [done, setDone] = useState(null);

  const slots = useFetch(() => api.get(`/doctors/${doctor._id}/slots`, { date }), [doctor._id, date]);

  const form = useForm({
    initial: { reason: '', patientPhone: user?.phone || '' },
    validate: (v) => ({
      reason: v.reason.trim().length < 3 ? 'Briefly describe the reason for your visit' : '',
      patientPhone: !/^\+?[0-9][0-9\s-]{8,16}[0-9]$/.test(v.patientPhone.trim()) ? 'Enter a valid phone number' : '',
    }),
    onSubmit: async (v) => {
      if (!time) throw new Error('Please choose a time slot');
      try {
        const { appointment } = await api.post('/appointments', { doctor: doctor._id, date, time, ...v });
        setDone(appointment);
        toast.success('Appointment booked');
      } catch (err) {
        if (err.status === 409) {
          setTime('');
          slots.reload();
        }
        throw err;
      }
    },
  });

  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center">
        <CalendarCheck2 className="mx-auto size-12 text-brand-600" />
        <h3 className="mt-3 text-xl font-bold text-slate-900">You’re booked!</h3>
        <p className="mt-2 text-slate-700">
          {doctor.name} · {formatDate(done.date, { weekday: 'long', day: 'numeric', month: 'long' })} at {time12(done.time)}
        </p>
        <p className="mt-1 text-sm text-slate-500">Reference {done.reference} · Pay {money(done.fee)} at the clinic</p>
        <Button to="/appointments" className="mt-5">View my appointments</Button>
      </div>
    );
  }

  const canBook = user?.role === 'patient';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-slate-900">Book an appointment</h2>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium text-slate-700">1. Choose a date</legend>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
          {dates.map((d) => {
            const dt = new Date(`${d}T00:00`);
            const off = !consultDays.has(dt.getDay());
            return (
              <button
                key={d}
                type="button"
                disabled={off}
                aria-pressed={d === date}
                onClick={() => {
                  setDate(d);
                  setTime('');
                }}
                className={`flex w-16 shrink-0 flex-col items-center rounded-xl border py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-35 ${d === date ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 hover:border-brand-400'}`}
              >
                <span className="text-xs">{dt.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                <span className="text-lg font-bold">{dt.getDate()}</span>
                <span className="text-xs">{dt.toLocaleDateString('en-GB', { month: 'short' })}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-slate-700">2. Choose a time</legend>
        <div className="mt-2 min-h-24" aria-live="polite">
          {slots.loading ? (
            <p className="flex items-center gap-2 py-6 text-sm text-slate-500"><Loader2 className="size-4 animate-spin" /> Loading available times…</p>
          ) : slots.error ? (
            <p className="py-4 text-sm text-red-600">{slots.error.message} <button type="button" onClick={slots.reload} className="underline">Retry</button></p>
          ) : slots.data.closed ? (
            <p className="flex items-center gap-2 py-6 text-sm text-slate-500"><CalendarX className="size-4" /> {slots.data.closed}</p>
          ) : !slots.data.slots.some((s) => s.available) ? (
            <p className="py-6 text-sm text-slate-500">Fully booked on this date. Please try another day.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.data.slots.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  disabled={!s.available}
                  aria-pressed={time === s.time}
                  onClick={() => setTime(s.time)}
                  title={!s.available ? (s.reason === 'booked' ? 'Already booked' : 'No longer available') : undefined}
                  className={`h-10 rounded-lg border text-sm font-semibold transition disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 disabled:line-through ${time === s.time ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 hover:border-brand-500'}`}
                >
                  {time12(s.time)}
                </button>
              ))}
            </div>
          )}
        </div>
      </fieldset>

      {!user ? (
        <Button className="mt-5 w-full" onClick={() => navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`)}>Sign in to book</Button>
      ) : !canBook ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Booking is available for patient accounts. You are signed in as {user.role}.</p>
      ) : (
        <form noValidate onSubmit={form.handleSubmit} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          <p className="text-sm font-medium text-slate-700">3. Your details</p>
          <FormError message={form.submitError} />
          <Textarea form={form} name="reason" label="Reason for visit" rows={2} required />
          <Input form={form} name="patientPhone" label="Phone" type="tel" required />
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
            <span className="flex items-center gap-2 text-slate-600"><Clock className="size-4" /> {time ? `${formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}, ${time12(time)}` : 'No time selected'}</span>
            <strong>{money(doctor.fee)}</strong>
          </div>
          <Button type="submit" loading={form.submitting} disabled={!time} className="w-full">Confirm booking</Button>
        </form>
      )}
    </div>
  );
}
