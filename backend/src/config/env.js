import 'dotenv/config'

const required = (key, fallback) => process.env[key] || fallback

export const env = {
  nodeEnv: required('NODE_ENV', 'development'),
  port: Number(required('PORT', '4000')),
  databaseUrl: required('DATABASE_URL', 'postgres://postgres:postgres@localhost:5432/chiraa_sda'),
  sessionCookieName: required('SESSION_COOKIE_NAME', 'chiraa_session'),
  sessionSecret: required('SESSION_SECRET', 'replace-with-a-long-random-secret'),
  sessionDays: Number(required('SESSION_DAYS', '7')),
  corsOrigin: required('CORS_ORIGIN', 'http://localhost:5173'),
  seedPassword: required('SEED_PASSWORD', 'Demo1234!'),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
}
