import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { DAYS } from '../../lib/status';
import { localDate, formatDate } from '../../lib/format';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

/** Edits weekly consultation hours (multiple blocks per day) and blocked dates. */
export default function ScheduleEditor({ schedule, onSchedule, blockedDates, onBlocked, slotMinutes, onSlotMinutes }) {
  const [newDate, setNewDate] = useState('');
  const update = (idx, patch) => onSchedule(schedule.map((b, i) => (i === idx ? { ...b, ...patch } : b)));

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="slot-len" className="text-sm font-medium text-slate-700">Appointment length</label>
        <select id="slot-len" value={slotMinutes} onChange={(e) => onSlotMinutes(Number(e.target.value))} className="mt-1.5 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
          {[10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}
        </select>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Weekly consultation hours</legend>
        <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
          {ORDER.map((day) => {
            const blocks = schedule.map((b, i) => ({ ...b, i })).filter((b) => b.day === day);
            return (
              <li key={day} className="flex flex-wrap items-start gap-3 p-3">
                <span className="w-24 pt-2 text-sm font-semibold text-slate-800">{DAYS[day]}</span>
                <div className="flex flex-1 flex-col gap-2">
                  {blocks.length === 0 && <span className="pt-2 text-sm text-slate-400">Closed</span>}
                  {blocks.map((b) => (
                    <div key={b.i} className="flex items-center gap-2">
                      <input type="time" value={b.start} onChange={(e) => update(b.i, { start: e.target.value })} aria-label={`${DAYS[day]} start`} className="h-9 rounded-lg border border-slate-300 px-2 text-sm" />
                      <span className="text-slate-400">–</span>
                      <input type="time" value={b.end} onChange={(e) => update(b.i, { end: e.target.value })} aria-label={`${DAYS[day]} end`} className="h-9 rounded-lg border border-slate-300 px-2 text-sm" />
                      <button type="button" onClick={() => onSchedule(schedule.filter((_, i) => i !== b.i))} aria-label={`Remove ${DAYS[day]} hours`} className="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => onSchedule([...schedule, { day, start: blocks.at(-1)?.end || '09:00', end: '13:00' }])} className="flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                  <Plus className="size-4" /> Hours
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Unavailable dates (leave, holidays)</legend>
        <div className="mt-2 flex gap-2">
          <input type="date" min={localDate()} value={newDate} onChange={(e) => setNewDate(e.target.value)} aria-label="Date to block" className="h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <button
            type="button"
            disabled={!newDate || blockedDates.includes(newDate)}
            onClick={() => {
              onBlocked([...blockedDates, newDate].sort());
              setNewDate('');
            }}
            className="h-10 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-40"
          >
            Block date
          </button>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {blockedDates.filter((d) => d >= localDate()).map((d) => (
            <li key={d} className="flex items-center gap-1 rounded-full bg-red-50 py-1 pr-1 pl-3 text-sm text-red-700">
              {formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}
              <button type="button" onClick={() => onBlocked(blockedDates.filter((x) => x !== d))} aria-label={`Unblock ${d}`} className="grid size-6 place-items-center rounded-full hover:bg-red-100"><X className="size-3.5" /></button>
            </li>
          ))}
          {!blockedDates.some((d) => d >= localDate()) && <li className="text-sm text-slate-400">No upcoming blocked dates</li>}
        </ul>
      </fieldset>
    </div>
  );
}
