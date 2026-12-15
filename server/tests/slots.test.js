import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateSlots, isSlotBookable, canPatientCancel, dateClosedReason, scheduleError, isValidDateStr, toMinutes, fromMinutes } from '../src/lib/slots.js';

// Wednesday 10 June 2026, 08:00 local
const NOW = new Date(2026, 5, 10, 8, 0);
const doctor = {
  slotMinutes: 30,
  schedule: [
    { day: 3, start: '09:00', end: '11:00' }, // Wednesday
    { day: 3, start: '14:00', end: '15:00' },
    { day: 4, start: '10:00', end: '12:00' }, // Thursday
  ],
  blockedDates: ['2026-06-18'],
};

test('time helpers round-trip', () => {
  assert.equal(toMinutes('09:30'), 570);
  assert.equal(fromMinutes(570), '09:30');
  assert.ok(isValidDateStr('2026-06-10'));
  assert.ok(!isValidDateStr('2026-02-31'));
});

test('generates slots for every block on the day, in order', () => {
  const { slots, closed } = generateSlots(doctor, '2026-06-10', [], NOW);
  assert.equal(closed, null);
  assert.deepEqual(slots.map((s) => s.time), ['09:00', '09:30', '10:00', '10:30', '14:00', '14:30']);
});

test('slots within the 1-hour lead time and booked slots are unavailable', () => {
  const { slots } = generateSlots(doctor, '2026-06-10', ['10:30'], NOW);
  const by = Object.fromEntries(slots.map((s) => [s.time, s]));
  assert.equal(by['09:00'].available, true); // exactly 1h ahead
  assert.equal(by['10:30'].available, false);
  assert.equal(by['10:30'].reason, 'booked');
  const later = generateSlots(doctor, '2026-06-10', [], new Date(2026, 5, 10, 9, 15)).slots;
  assert.equal(later.find((s) => s.time === '10:00').available, false);
  assert.equal(later.find((s) => s.time === '10:30').available, true);
});

test('closed dates: past, no schedule, blocked, beyond window', () => {
  assert.equal(dateClosedReason(doctor, '2026-06-09', NOW), 'This date is in the past');
  assert.match(dateClosedReason(doctor, '2026-06-12', NOW), /does not consult/); // Friday
  assert.match(dateClosedReason(doctor, '2026-06-18', NOW), /unavailable/); // blocked Thursday
  assert.match(dateClosedReason(doctor, '2026-08-20', NOW), /in advance/);
  assert.equal(generateSlots(doctor, '2026-06-12', [], NOW).slots.length, 0);
});

test('isSlotBookable rejects unknown, taken and misaligned times', () => {
  assert.ok(isSlotBookable(doctor, '2026-06-11', '10:30', [], NOW));
  assert.ok(!isSlotBookable(doctor, '2026-06-11', '10:15', [], NOW));
  assert.ok(isSlotBookable(doctor, '2026-06-11', '11:30', [], NOW)); // ends exactly at 12:00
  assert.ok(!isSlotBookable(doctor, '2026-06-11', '12:00', [], NOW)); // would run past closing
  assert.ok(!isSlotBookable(doctor, '2026-06-11', '10:30', ['10:30'], NOW)); // already taken
});

test('last slot must finish before the block ends', () => {
  const { slots } = generateSlots(doctor, '2026-06-11', [], NOW);
  assert.deepEqual(slots.map((s) => s.time), ['10:00', '10:30', '11:00', '11:30']);
});

test('patients can cancel only booked appointments 2+ hours ahead', () => {
  assert.ok(canPatientCancel({ status: 'booked', date: '2026-06-10', time: '10:00' }, NOW));
  assert.ok(!canPatientCancel({ status: 'booked', date: '2026-06-10', time: '09:30' }, NOW));
  assert.ok(!canPatientCancel({ status: 'completed', date: '2026-06-11', time: '10:00' }, NOW));
});

test('schedule validation catches bad and overlapping hours', () => {
  assert.equal(scheduleError([{ day: 1, start: '09:00', end: '12:00' }]), null);
  assert.match(scheduleError([{ day: 1, start: '12:00', end: '09:00' }]), /after/);
  assert.match(scheduleError([{ day: 1, start: '09:00', end: '12:00' }, { day: 1, start: '11:00', end: '13:00' }]), /overlap/);
  assert.match(scheduleError([{ day: 1, start: '9am', end: '12:00' }]), /HH:mm/);
});
