/**
 * Appointment slot engine — pure functions, unit tested in tests/slots.test.js.
 * Dates are 'YYYY-MM-DD' and times 'HH:mm' in the clinic's local time
 * (the server sets process.env.TZ from CLINIC_TZ, see config/env.js).
 */
export const BOOKING_WINDOW_DAYS = 30; // how far ahead patients may book
export const MIN_LEAD_MINUTES = 60; // earliest bookable slot is 1 hour from now
export const CANCEL_CUTOFF_HOURS = 2; // patients may cancel up to 2 hours before

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(total) {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Local date string for a Date (or now). */
export function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseLocalDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Date + time -> Date in local time. */
export function toDateTime(dateStr, time) {
  const d = parseLocalDate(dateStr);
  const mins = toMinutes(time);
  d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
  return d;
}

export function isValidDateStr(dateStr) {
  if (!DATE_RE.test(dateStr)) return false;
  const d = parseLocalDate(dateStr);
  return localDateStr(d) === dateStr; // rejects 2026-02-31 etc.
}

/** Why a date can't be booked, or null if it can. */
export function dateClosedReason(doctor, dateStr, now = new Date()) {
  if (!isValidDateStr(dateStr)) return 'Invalid date';
  const today = localDateStr(now);
  if (dateStr < today) return 'This date is in the past';
  const last = new Date(now);
  last.setDate(last.getDate() + BOOKING_WINDOW_DAYS);
  if (dateStr > localDateStr(last)) return `Bookings open ${BOOKING_WINDOW_DAYS} days in advance`;
  if ((doctor.blockedDates || []).includes(dateStr)) return 'The doctor is unavailable on this date';
  const day = parseLocalDate(dateStr).getDay();
  if (!(doctor.schedule || []).some((b) => b.day === day)) return 'The doctor does not consult on this day';
  return null;
}

/**
 * All slots for a doctor on a date, each marked available or not.
 * booked: array of 'HH:mm' already taken.
 */
export function generateSlots(doctor, dateStr, booked = [], now = new Date()) {
  const closed = dateClosedReason(doctor, dateStr, now);
  if (closed) return { closed, slots: [] };

  const day = parseLocalDate(dateStr).getDay();
  const step = doctor.slotMinutes || 30;
  const takenSet = new Set(booked);
  const earliest = new Date(now.getTime() + MIN_LEAD_MINUTES * 60000);
  const slots = [];

  for (const block of doctor.schedule.filter((b) => b.day === day).sort((a, b) => toMinutes(a.start) - toMinutes(b.start))) {
    for (let t = toMinutes(block.start); t + step <= toMinutes(block.end); t += step) {
      const time = fromMinutes(t);
      const past = toDateTime(dateStr, time) < earliest;
      slots.push({ time, available: !past && !takenSet.has(time), reason: past ? 'past' : takenSet.has(time) ? 'booked' : undefined });
    }
  }
  return { closed: slots.length ? null : 'No slots on this date', slots };
}

export function isSlotBookable(doctor, dateStr, time, booked = [], now = new Date()) {
  const { slots } = generateSlots(doctor, dateStr, booked, now);
  return slots.some((s) => s.time === time && s.available);
}

/** Patients may cancel a booked appointment until the cutoff. */
export function canPatientCancel(appointment, now = new Date()) {
  if (appointment.status !== 'booked') return false;
  const start = toDateTime(appointment.date, appointment.time);
  return start.getTime() - now.getTime() >= CANCEL_CUTOFF_HOURS * 3600000;
}

/** Validates a weekly schedule: times in order and blocks on the same day not overlapping. */
export function scheduleError(schedule = []) {
  const byDay = new Map();
  for (const b of schedule) {
    if (!TIME_RE.test(b.start) || !TIME_RE.test(b.end)) return 'Times must be in HH:mm format';
    if (toMinutes(b.end) <= toMinutes(b.start)) return 'End time must be after start time';
    byDay.set(b.day, [...(byDay.get(b.day) || []), b]);
  }
  for (const blocks of byDay.values()) {
    const sorted = blocks.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    for (let i = 1; i < sorted.length; i++) if (toMinutes(sorted[i].start) < toMinutes(sorted[i - 1].end)) return 'Consultation hours on the same day overlap';
  }
  return null;
}
