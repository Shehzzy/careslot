import mongoose from 'mongoose';

const blockSchema = new mongoose.Schema(
  {
    day: { type: Number, min: 0, max: 6, required: true }, // 0 = Sunday
    start: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    end: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  },
  { _id: false },
);

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true }, // login account (optional)
    name: { type: String, required: true, trim: true },
    specialty: { type: String, required: true, trim: true, index: true },
    qualifications: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 1500, default: '' },
    photo: { type: String, default: '' },
    fee: { type: Number, required: true, min: 0 },
    experienceYears: { type: Number, min: 0, default: 0 },
    languages: [{ type: String, trim: true }],
    schedule: { type: [blockSchema], default: [] },
    slotMinutes: { type: Number, enum: [10, 15, 20, 30, 45, 60], default: 30 },
    blockedDates: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Doctor = mongoose.model('Doctor', doctorSchema);
