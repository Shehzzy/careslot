# CareSlot

Appointment booking for a clinic with several doctors. Patients pick a doctor and book an open time slot. Doctors see their day and record how each visit went. Admins manage doctors, schedules and bookings.

Two people can't book the same slot, even if they click at the same moment.

Built with MongoDB, Express, React and Node.js, plus Tailwind CSS and Zod.

## Run it

```bash
npm run install:all
cp server/.env.example server/.env   # add your MONGO_URI and JWT_SECRET
npm run seed
npm run dev                          # http://localhost:5173
```

## Demo logins

- Patient: patient@careslot.dev / Patient@123
- Doctor: doctor@careslot.dev / Doctor@123
- Admin: admin@careslot.dev / Admin@12345

All doctors, patients and appointments are demo data.
