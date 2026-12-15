import { z } from 'zod';
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { ApiError, notFound, forbidden } from '../utils/ApiError.js';
import { parsePagination, paginated } from '../utils/pagination.js';
import { isSlotBookable, generateSlots, canPatientCancel, localDateStr, DATE_RE, TIME_RE, CANCEL_CUTOFF_HOURS } from '../lib/slots.js';

export const bookSchema = z.object({
  doctor: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a doctor'),
  date: z.string().regex(DATE_RE, 'Choose a date'),
  time: z.string().regex(TIME_RE, 'Choose a time'),
  reason: z.string().trim().min(3, 'Briefly describe the reason for your visit').max(500),
  patientPhone: z.string().trim().regex(/^\+?[0-9][0-9\s-]{8,16}[0-9]$/, 'Enter a valid phone number'),
});

export const statusSchema = z.object({
  status: z.enum(['completed', 'no-show', 'cancelled']),
  doctorNotes: z.string().trim().max(2000).optional(),
});

const reference = () => `CS-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0')}`;

/** POST /api/appointments — a patient books a slot. */
export async function book(req, res) {
  const { doctor: doctorId, date, time, reason, patientPhone } = req.body;
  const doctor = await Doctor.findOne({ _id: doctorId, active: true }).lean();
  if (!doctor) throw new ApiError(404, 'This doctor is not available for booking');

  const booked = await Appointment.find({ doctor: doctor._id, date, holdsSlot: true }).distinct('time');
  if (!isSlotBookable(doctor, date, time, booked)) {
    const { closed } = generateSlots(doctor, date, booked);
    throw new ApiError(409, closed || 'That time is no longer available. Please choose another slot.', { time: 'Slot unavailable' });
  }

  try {
    const appointment = await Appointment.create({
      reference: reference(),
      doctor: doctor._id,
      patient: req.user._id,
      date,
      time,
      reason,
      patientName: req.user.name,
      patientPhone,
      fee: doctor.fee,
    });
    res.status(201).json({ appointment: { ...appointment.toObject(), doctor } });
  } catch (err) {
    // Race condition: someone took the slot between our check and insert.
    if (err.code === 11000) {
      const mine = err.keyPattern?.patient;
      throw new ApiError(409, mine ? 'You already have another appointment at this time' : 'Sorry, that slot was just booked by someone else. Please pick another.', { time: 'Slot unavailable' });
    }
    throw err;
  }
}

/** GET /api/appointments/mine — patient's own appointments. */
export async function mine(req, res) {
  const appointments = await Appointment.find({ patient: req.user._id }).sort({ date: -1, time: -1 }).populate('doctor', 'name specialty photo fee').lean();
  const now = new Date();
  res.json({ appointments: appointments.map((a) => ({ ...a, canCancel: canPatientCancel(a, now) })) });
}

/** PATCH /api/appointments/:id/cancel — patient cancels their own appointment. */
export async function cancelMine(req, res) {
  const appt = await Appointment.findOne({ _id: req.params.id, patient: req.user._id });
  if (!appt) throw notFound('Appointment');
  if (!canPatientCancel(appt)) throw new ApiError(400, `Appointments can be cancelled online up to ${CANCEL_CUTOFF_HOURS} hours before the start time. Please call the clinic.`);
  appt.status = 'cancelled';
  appt.cancelledBy = 'patient';
  await appt.save();
  res.json({ appointment: appt });
}

/** GET /api/appointments/doctor?date= — logged-in doctor's schedule for a day. */
export async function doctorDay(req, res) {
  const doctor = await Doctor.findOne({ user: req.user._id }).lean();
  if (!doctor) throw notFound('Doctor profile');
  const date = DATE_RE.test(req.query.date || '') ? req.query.date : localDateStr();
  const appointments = await Appointment.find({ doctor: doctor._id, date }).sort({ time: 1 }).lean();
  const upcoming = await Appointment.countDocuments({ doctor: doctor._id, status: 'booked', date: { $gte: localDateStr() } });
  res.json({ date, doctor, appointments, upcoming });
}

/** PATCH /api/appointments/:id/status — doctor (own) or admin updates the outcome. */
export async function updateStatus(req, res) {
  const appt = await Appointment.findById(req.params.id);
  if (!appt) throw notFound('Appointment');
  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id }).select('_id').lean();
    if (!doctor || String(doctor._id) !== String(appt.doctor)) throw forbidden();
  }
  const { status, doctorNotes } = req.body;
  if (appt.status !== 'booked') throw new ApiError(400, `This appointment is already ${appt.status}`);
  if (status !== 'cancelled' && appt.date > localDateStr()) throw new ApiError(400, 'You can record the outcome on or after the appointment date');
  appt.status = status;
  if (status === 'cancelled') appt.cancelledBy = req.user.role === 'admin' ? 'admin' : 'doctor';
  if (doctorNotes !== undefined) appt.doctorNotes = doctorNotes;
  await appt.save();
  res.json({ appointment: appt });
}

/** GET /api/appointments — admin list with filters. */
export async function adminList(req, res) {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20 });
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.doctor) filter.doctor = req.query.doctor;
  if (DATE_RE.test(req.query.from || '')) filter.date = { ...filter.date, $gte: req.query.from };
  if (DATE_RE.test(req.query.to || '')) filter.date = { ...filter.date, $lte: req.query.to };
  const [items, total] = await Promise.all([
    Appointment.find(filter).sort({ date: -1, time: -1 }).skip(skip).limit(limit).populate('doctor', 'name specialty').populate('patient', 'name email').lean(),
    Appointment.countDocuments(filter),
  ]);
  res.json(paginated(items, total, page, limit));
}
