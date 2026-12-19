import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 4000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  firebase: {
    apiKey: process.env.FIREBASE_API_KEY || '',
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
  },
};

export function assertConfig() {
  const missing = ['FIREBASE_API_KEY', 'FIREBASE_PROJECT_ID', 'FIREBASE_STORAGE_BUCKET'].filter(
    (k) => !process.env[k],
  );
  if (missing.length) {
    throw new Error(`Missing required env: ${missing.join(', ')}. Copy .env.example to .env.`);
  }
}
