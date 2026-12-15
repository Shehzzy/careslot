import 'dotenv/config';

// All slot maths uses the clinic's local time.
process.env.TZ = process.env.CLINIC_TZ || 'Asia/Karachi';

const isProd = process.env.NODE_ENV === 'production';

export const env = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/careslot',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-secret-change-me'),
  jwtExpiresDays: Number(process.env.JWT_EXPIRES_DAYS) || 7,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.jwtSecret) {
  throw new Error('JWT_SECRET must be set in production. See server/.env.example');
}
