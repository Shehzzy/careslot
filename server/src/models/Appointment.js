import mongoose from 'mongoose';

export const STATUSES = ['booked', 'completed', 'cancelled', 'no-show'];

const appointmentSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    status: { type: String, enum: STATUSES, default: 'booked', index: true },
    // true while the appointment occupies its slot (anything except cancelled)
    holdsSlot: { type: Boolean, default: true },
    reason: { type: String, trim: true, maxlength: 500 },
    patientName: String,
    patientPhone: String,
    fee: Number,
    doctorNotes: { type: String, trim: true, maxlength: 2000 },
    cancelledBy: { type: String, enum: ['patient', 'doctor', 'admin'] },
  },
  { timestamps: true },
);

/**
 * THE double-booking guard: at most one slot-holding appointment per
 * doctor, date and time. Two simultaneous requests for the same slot →
 * MongoDB rejects the second insert with a duplicate-key error.
 */
appointmentSchema.index({ doctor: 1, date: 1, time: 1 }, { unique: true, partialFilterExpression: { holdsSlot: true } });
// A patient can't hold two appointments at the same moment.
appointmentSchema.index({ patient: 1, date: 1, time: 1 }, { unique: true, partialFilterExpression: { holdsSlot: true } });

appointmentSchema.pre('save', function syncHold() {
  this.holdsSlot = this.status !== 'cancelled';
});

export const Appointment = mongoose.model('Appointment', appointmentSchema);
