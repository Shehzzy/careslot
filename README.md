# CareSlot: MERN Clinic Appointment Booking

A complete full-stack booking system for a multi-doctor clinic. Patients find a doctor and book a live slot. Doctors run their day and record outcomes. Admins manage doctors, schedules and every booking.

**Stack:** MongoDB · Express 5 · React 19 · Node.js · Mongoose · React Router 7 · Tailwind CSS v4 · Zod · JWT (httpOnly cookies)

## Features

**Patients**
- Browse doctors by specialty, or search by name. Each profile shows qualifications, fee, languages and weekly hours.
- A booking widget with a 14-day date strip and a live slot grid. Days the doctor doesn't consult are disabled. Booked or expired slots are struck through.
- Confirmed bookings get a reference number. Patients see upcoming and past appointments, and the doctor's notes after a visit.
- Online cancellation up to 2 hours before the appointment, which releases the slot right away

**Doctors** (`/doctor`)
- Day view of appointments in time order, with patient phone and reason
- Mark visits completed (with consultation notes the patient can see), no-show or cancelled
- Availability editor:
  - several time blocks per day (e.g. morning and evening clinic)
  - appointment length from 10 to 60 minutes
  - blocked dates for leave and holidays

**Admin** (`/admin`)
- Overview:
  - today's count, upcoming bookings, active doctors, patients, and fees from completed visits
  - a 7-day load chart, the busiest doctors, and totals by status
- Appointments: filter by status, doctor and date range; cancel a booking
- Doctors:
  - add or edit a doctor's profile, fee and full schedule
  - optionally create the doctor's login at the same time
  - deactivate a doctor, which is blocked while they still have upcoming bookings

## Engineering highlights

- **Slot engine** (`server/src/lib/slots.js`): pure, unit-tested functions build a day's slots from the doctor's weekly blocks, slot length, blocked dates, existing bookings, a 30-day booking window and a 60-minute minimum lead time. The UI and the booking endpoint use the same functions, so what is shown is what can be booked.
- **No double booking, even under races:**
  - a partial unique index on `{doctor, date, time}` (only for appointments that hold the slot) guarantees one booking per slot at the database level
  - if two patients click the same slot at the same moment, the second gets a clear `409 Conflict`, and the slot grid refreshes
  - a second index stops a patient holding two appointments at the same time
  - cancelling sets `holdsSlot: false`, so the slot is free again without deleting history
- **Clinic time zone:** all date logic runs in `CLINIC_TZ` (default `Asia/Karachi`), so availability does not depend on where the server is hosted.
- **Role-based access** for patient, doctor and admin. Doctors can only see and update their own appointments. Outcomes can't be recorded for future visits.
- **Security:**
  - bcrypt password hashing and JWT in httpOnly SameSite cookies
  - rate-limited login and registration, plus Helmet headers
  - Zod validation on every write, with field errors shown in the forms
  - escaped regex search
- **Unit tests** for the slot engine (`npm test`, using Node's built-in test runner).

## Getting started

Requirements: **Node.js 20.19+** and **MongoDB** (local, or a free MongoDB Atlas cluster).

```bash
npm run install:all                      # installs root, server and client
cp server/.env.example server/.env       # then edit MONGO_URI / JWT_SECRET
npm run seed                             # demo doctors, patients and appointments
npm run dev                              # API on :5000, web app on :5173
```

Open http://localhost:5173.

### Demo accounts (created by the seed)

| Role    | Email                | Password    |
| ------- | -------------------- | ----------- |
| Patient | patient@careslot.dev | Patient@123 |
| Doctor  | doctor@careslot.dev  | Doctor@123  |
| Admin   | admin@careslot.dev   | Admin@12345 |

The login page has one-click buttons that fill in these accounts. All doctors, patients and appointments are fictional demo data.

### Production build

```bash
npm run build      # builds the React app into client/dist
npm start          # Express serves the API and the built app on :5000
```

Set `NODE_ENV=production`, a long random `JWT_SECRET`, `MONGO_URI` and `CLIENT_URL`.

## API

| Method | Endpoint | Access | Description |
| ------ | -------- | ------ | ----------- |
| POST | `/api/auth/register` | Public | Create patient account |
| POST | `/api/auth/login` · `/logout` | Public | Sign in / out (cookie) |
| GET / PATCH | `/api/auth/me` | Signed in | Current user / update profile or password |
| GET | `/api/doctors` | Public | Active doctors (`?specialty=&q=`) |
| GET | `/api/doctors/specialties` | Public | Specialties with doctor counts |
| GET | `/api/doctors/:id` | Public | Doctor profile |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Public | Live slot availability |
| GET | `/api/doctors/me/profile` | Doctor | Own profile |
| PUT | `/api/doctors/me/schedule` | Doctor | Update own hours, slot length, blocked dates, bio |
| GET | `/api/doctors/admin/all` | Admin | All doctors, including inactive |
| POST / PUT / DELETE | `/api/doctors/:id` | Admin | Create, update or deactivate a doctor |
| POST | `/api/appointments` | Patient | Book a slot |
| GET | `/api/appointments/mine` | Patient | Own appointments |
| PATCH | `/api/appointments/:id/cancel` | Patient | Cancel (up to 2 h before) |
| GET | `/api/appointments/doctor?date=` | Doctor | Doctor's day |
| PATCH | `/api/appointments/:id/status` | Doctor / Admin | Completed, no-show or cancelled, with notes |
| GET | `/api/appointments` | Admin | All appointments (filters and pagination) |
| GET | `/api/appointments/stats/overview` | Admin | Dashboard statistics |

## Project structure

```
careslot/
├── server/src/
│   ├── config/        env, db, roles
│   ├── lib/slots.js   slot engine (pure, tested)
│   ├── models/        User, Doctor, Appointment
│   ├── controllers/   auth, doctors, appointments, admin stats
│   ├── middleware/    auth, validation, errors
│   ├── routes/
│   └── seed/seed.js
├── server/tests/      node:test unit tests
└── client/src/
    ├── components/    ui kit, layouts, booking widget, schedule editor
    ├── pages/         public, patient, doctor/, admin/
    ├── context/       auth, toasts
    └── hooks/         useFetch, useForm, useDebounce
```
