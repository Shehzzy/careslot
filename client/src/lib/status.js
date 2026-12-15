export const STATUS_TONE = { booked: 'blue', completed: 'green', cancelled: 'gray', 'no-show': 'red' };
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "14:30" -> "2:30 PM" */
export function time12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Human summary of a weekly schedule, e.g. "Mon–Fri 9:00 AM – 1:00 PM". */
export function scheduleSummary(schedule = []) {
  const days = [...new Set(schedule.map((b) => b.day))].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return days.map((d) => SHORT_DAYS[d]).join(', ');
}
