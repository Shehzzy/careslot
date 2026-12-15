import { z } from 'zod';
import { Doctor } from '../models/Doctor.js';
import { Appointment } from '../models/Appointment.js';
import { User } from '../models/User.js';
import { ApiError, notFound, badRequest } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/pagination.js';
import { generateSlots, scheduleError, DATE_RE, TIME_RE } from '../lib/slots.js';

const block = z.object({ day: z.coerce.number().int().min(0).max(6), start: z.string().regex(TIME_RE, 'Use HH:mm'), end: z.string().regex(TIME_RE, 'Use HH:mm') });
const scheduleFields = {
  schedule: z.array(block).max(21).refine((s) => !scheduleError(s), { message: 'Check the consultation hours: end after start, no overlaps' }),
  slotMinutes: z.coerce.number().refine((n) => [10, 15, 20, 30, 45, 60].includes(n), 'Choose a valid slot length'),
  blockedDates: z.array(z.string().regex(DATE_RE)).max(200).optional().default([]),
};

export const doctorSchema = z.object({
  name: z.string().trim().min(3, 'Enter the doctor’s name').max(80),
  specialty: z.string().trim().min(2, 'Enter a specialty').max(60),
  qualifications: z.string().trim().max(200).optional().default(''),
  bio: z.string().trim().max(1500).optional().default(''),
  photo: z.string().trim().url('Enter a valid image URL').optional().or(z.literal('')),
  fee: z.coerce.number().min(0, 'Fee must be 0 or more'),
  experienceYears: z.coerce.number().int().min(0).max(70).optional().default(0),
  languages: z.array(z.string().trim().max(30)).max(8).optional().default([]),
  active: z.boolean().optional().default(true),
  // Optional login account for the doctor (create only)
  email: z.string().trim().toLowerCase().email('Enter a valid email').optional().or(z.literal('')),
  password: z.string().min(8, 'Password must be at least 8 characters').optional().or(z.literal('')),
  ...scheduleFields,
});

export const selfScheduleSchema = z.object({ ...scheduleFields, bio: z.string().trim().max(1500).optional() });

/* ---------- Public ---------- */

export async function listDoctors(req, res) {
  const filter = { active: true };
  if (req.query.specialty) filter.specialty = String(req.query.specialty);
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { specialty: rx }];
  }
  const doctors = await Doctor.find(filter).sort({ experienceYears: -1 }).select('-blockedDates').lean();
  res.json({ doctors });
}

export async function specialties(_req, res) {
  const rows = await Doctor.aggregate([{ $match: { active: true } }, { $group: { _id: '$specialty', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  res.json({ specialties: rows.map((r) => ({ name: r._id, count: r.count })) });
}

export async function getDoctor(req, res) {
  const doctor = await Doctor.findOne({ _id: req.params.id, active: true }).lean();
  if (!doctor) throw notFound('Doctor');
  res.json({ doctor });
}

/** GET /api/doctors/:id/slots?date=YYYY-MM-DD */
export async function doctorSlots(req, res) {
  const date = String(req.query.date || '');
  if (!DATE_RE.test(date)) throw badRequest('Provide a date as YYYY-MM-DD');
  const doctor = await Doctor.findOne({ _id: req.params.id, active: true }).lean();
  if (!doctor) throw notFound('Doctor');
  const booked = await Appointment.find({ doctor: doctor._id, date, holdsSlot: true }).distinct('time');
  res.json({ date, ...generateSlots(doctor, date, booked) });
}

/* ---------- Doctor (self) ---------- */

export async function myProfile(req, res) {
  const doctor = await Doctor.findOne({ user: req.user._id }).lean();
  if (!doctor) throw notFound('Doctor profile');
  res.json({ doctor });
}

export async function updateMySchedule(req, res) {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw notFound('Doctor profile');
  Object.assign(doctor, req.body);
  await doctor.save();
  res.json({ doctor });
}

/* ---------- Admin ---------- */

export async function adminListDoctors(_req, res) {
  const doctors = await Doctor.find().sort({ name: 1 }).populate('user', 'email').lean();
  res.json({ doctors });
}

export async function createDoctor(req, res) {
  const { email, password, ...data } = req.body;
  let user;
  if (email) {
    if (!password) throw badRequest('Set a password for the doctor’s login', { password: 'Required when an email is given' });
    user = await User.create({ name: data.name, email, password, role: 'doctor' });
  }
  try {
    const doctor = await Doctor.create({ ...data, user: user?._id });
    res.status(201).json({ doctor });
  } catch (err) {
    if (user) await user.deleteOne();
    throw err;
  }
}

export async function updateDoctor(req, res) {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw notFound('Doctor');
  const { email: _e, password: _p, ...data } = req.body; // login details are not changed here
  Object.assign(doctor, data);
  await doctor.save();
  if (doctor.user) await User.updateOne({ _id: doctor.user }, { name: doctor.name, active: doctor.active });
  res.json({ doctor });
}

/** Deactivates (never hard-deletes) so appointment history stays intact. */
export async function deactivateDoctor(req, res) {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw notFound('Doctor');
  const upcoming = await Appointment.countDocuments({ doctor: doctor._id, status: 'booked' });
  if (upcoming && req.query.force !== 'true') {
    throw new ApiError(409, `This doctor has ${upcoming} upcoming appointment(s). Cancel or complete them first.`);
  }
  doctor.active = false;
  await doctor.save();
  res.json({ doctor });
}
