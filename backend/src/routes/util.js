import { FirebaseError } from '../firebase.js';

/** Wrap async handlers so thrown errors become clean JSON responses. */
export const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    const status = e instanceof FirebaseError ? e.status : 500;
    if (status >= 500) console.error(e);
    let message = e.message || 'Something went wrong';
    if (/insufficient permissions/i.test(message)) {
      message += ' (Are the card_* Firestore rules published? See firestore.rules.)';
    }
    res.status(status).json({ error: message });
  }
};
