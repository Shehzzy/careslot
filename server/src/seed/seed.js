/**
 * Seeds demo doctors, users and appointments. Run: npm run seed
 * WARNING: clears existing CareSlot data.
 */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { Appointment } from '../models/Appointment.js';
import { generateSlots, localDateStr } from '../lib/slots.js';

const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&h=600&q=70`;
const weekdays = (start, end, days = [1, 2, 3, 4, 5]) => days.map((day) => ({ day, start, end }));

const doctors = [
  { name: 'Dr. Sana Malik', specialty: 'Cardiology', qualifications: 'MBBS, FCPS (Cardiology)', fee: 3500, experienceYears: 14, photo: photo('photo-1559839734-2b71ea197ec2'), languages: ['English', 'Urdu'], schedule: weekdays('09:00', '13:00'), slotMinutes: 20, bio: 'Consultant cardiologist focused on preventive heart care, hypertension and cholesterol management.' },
  { name: 'Dr. Ahmed Raza', specialty: 'Dermatology', qualifications: 'MBBS, MCPS (Dermatology)', fee: 2500, experienceYears: 9, photo: photo('photo-1612349317150-e413f6a5b16d'), languages: ['English', 'Urdu', 'Punjabi'], schedule: [...weekdays('14:00', '18:00', [1, 3, 5]), { day: 6, start: '10:00', end: '13:00' }], slotMinutes: 15, bio: 'Treats acne, eczema, pigmentation and hair loss with evidence-based skincare plans.' },
  { name: 'Dr. Ayesha Khan', specialty: 'Paediatrics', qualifications: 'MBBS, FCPS (Paediatrics)', fee: 2000, experienceYears: 11, photo: photo('photo-1594824476967-48c8b964273f'), languages: ['English', 'Urdu'], schedule: [...weekdays('10:00', '14:00'), ...weekdays('17:00', '19:00', [2, 4])], slotMinutes: 20, bio: 'Caring for newborns to teenagers: growth, vaccinations, nutrition and common childhood illnesses.' },
  { name: 'Dr. Usman Tariq', specialty: 'Orthopaedics', qualifications: 'MBBS, FRCS (Ortho)', fee: 4000, experienceYears: 18, photo: photo('photo-1622253692010-333f2da6031d'), languages: ['English', 'Urdu'], schedule: weekdays('16:00', '20:00', [1, 2, 4]), slotMinutes: 30, bio: 'Sports injuries, joint pain, back problems and post-surgery rehabilitation.' },
  { name: 'Dr. Hina Shah', specialty: 'Gynaecology', qualifications: 'MBBS, FCPS (Obs & Gynae)', fee: 3000, experienceYears: 12, photo: photo('photo-1651008376811-b90baee60c1f'), languages: ['English', 'Urdu', 'Sindhi'], schedule: weekdays('09:30', '13:30', [1, 2, 3, 4, 6]), slotMinutes: 30, bio: 'Antenatal care, women’s health and fertility counselling in a supportive setting.' },
  { name: 'Dr. Bilal Qureshi', specialty: 'General Medicine', qualifications: 'MBBS, MRCP', fee: 1500, experienceYears: 7, photo: photo('photo-1537368910025-700350fe46c7'), languages: ['English', 'Urdu'], schedule: [...weekdays('09:00', '17:00', [1, 2, 3, 4, 5]), { day: 6, start: '09:00', end: '13:00' }], slotMinutes: 15, bio: 'Family physician for fevers, infections, diabetes, blood pressure and general check-ups.' },
];

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Doctor.deleteMany({}), Appointment.deleteMany({})]);

  const [, patient, doctorUser] = await User.create([
    { name: 'Clinic Admin', email: 'admin@careslot.dev', password: 'Admin@12345', role: 'admin' },
    { name: 'Ali Hassan', email: 'patient@careslot.dev', password: 'Patient@123', role: 'patient', phone: '0300 1234567' },
    { name: 'Dr. Bilal Qureshi', email: 'doctor@careslot.dev', password: 'Doctor@123', role: 'doctor' },
  ]);
  const extraPatients = await User.create(
    ['Fatima Noor', 'Hamza Ali', 'Sadia Rauf', 'Imran Siddiqui'].map((name, i) => ({ name, email: `patient${i + 2}@careslot.dev`, password: 'Patient@123', role: 'patient' })),
  );

  const created = await Doctor.insertMany(doctors.map((d) => (d.name === 'Dr. Bilal Qureshi' ? { ...d, user: doctorUser._id } : d)));

  // Upcoming appointments from real available slots, plus some past history.
  const allPatients = [patient, ...extraPatients];
  const appts = [];
  const taken = new Set(); // patient|date|time, mirrors the unique index
  const free = (p, date, time) => !taken.has(`${p._id}|${date}|${time}`) && taken.add(`${p._id}|${date}|${time}`);
  let n = 0;
  for (let offset = 0; offset < 6; offset++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const date = localDateStr(d);
    for (const doc of created) {
      const open = generateSlots(doc, date, []).slots.filter((s) => s.available);
      for (const slot of open.slice(1, 3)) {
        const p = allPatients[n++ % allPatients.length];
        if (!free(p, date, slot.time)) continue;
        appts.push({ reference: `CS-SEED${n}`, doctor: doc._id, patient: p._id, date, time: slot.time, reason: 'Follow-up consultation', patientName: p.name, patientPhone: '0300 1234567', fee: doc.fee });
      }
    }
  }
  for (let back = 1; back <= 5; back++) {
    const d = new Date();
    d.setDate(d.getDate() - back);
    const date = localDateStr(d);
    for (const [i, doc] of created.entries()) {
      const block = doc.schedule.find((b) => b.day === d.getDay());
      if (!block) continue;
      const p = allPatients[(back + i) % allPatients.length];
      if (!free(p, date, block.start)) continue;
      appts.push({ reference: `CS-PAST${back}${i}`, doctor: doc._id, patient: p._id, date, time: block.start, reason: 'Consultation', patientName: p.name, patientPhone: '0300 1234567', fee: doc.fee, status: (back + i) % 5 === 0 ? 'no-show' : 'completed', doctorNotes: 'Advised rest and follow-up in two weeks.' });
    }
  }
  await Appointment.insertMany(appts.map((a) => ({ ...a, holdsSlot: a.status !== 'cancelled' })));

  console.log(`✔ Seeded ${created.length} doctors, ${appts.length} appointments`);
  console.log('  Admin:   admin@careslot.dev / Admin@12345');
  console.log('  Doctor:  doctor@careslot.dev / Doctor@123');
  console.log('  Patient: patient@careslot.dev / Patient@123');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('✖ Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
