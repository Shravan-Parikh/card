import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 4000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  /** Where the site lives: the link on every card, and what draws the print files. */
  siteUrl: (process.env.SITE_URL || (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map((s) => s.trim()).find((s) => s && !s.includes('*')) || 'http://localhost:3000').replace(/\/$/, ''),
  /** Account ids (not emails) allowed to see every order. */
  adminUids: (process.env.ADMIN_UIDS || '').split(',').map((s) => s.trim()).filter(Boolean),
  /** Price of one card in rupees. 0 means it isn't set, and the site doesn't mention one. */
  cardPrice: Math.max(0, Math.trunc(Number(process.env.CARD_PRICE) || 0)),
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
