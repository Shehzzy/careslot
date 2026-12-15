import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { User } from '../models/User.js';
import { localDateStr } from '../lib/slots.js';

/** GET /api/admin/stats */
export async function stats(_req, res) {
  const today = localDateStr();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return localDateStr(d);
  });

  const [todayCount, upcoming, doctors, patients, byStatus, perDay, perDoctor, revenue] = await Promise.all([
    Appointment.countDocuments({ date: today, holdsSlot: true }),
    Appointment.countDocuments({ status: 'booked', date: { $gte: today } }),
    Doctor.countDocuments({ active: true }),
    User.countDocuments({ role: 'patient' }),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Appointment.aggregate([{ $match: { date: { $in: days }, holdsSlot: true } }, { $group: { _id: '$date', count: { $sum: 1 } } }]),
    Appointment.aggregate([
      { $match: { date: { $gte: today }, status: 'booked' } },
      { $group: { _id: '$doctor', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
      { $lookup: { from: 'doctors', localField: '_id', foreignField: '_id', as: 'doctor' } },
      { $project: { count: 1, name: { $first: '$doctor.name' }, specialty: { $first: '$doctor.specialty' } } },
    ]),
    Appointment.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, total: { $sum: '$fee' } } }]),
  ]);

  const dayMap = new Map(perDay.map((d) => [d._id, d.count]));
  res.json({
    todayCount,
    upcoming,
    doctors,
    patients,
    revenue: revenue[0]?.total || 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    week: days.map((date) => ({ date, count: dayMap.get(date) || 0 })),
    perDoctor,
  });
}
