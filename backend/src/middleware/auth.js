import { verifyIdToken, FirebaseError } from '../firebase.js';
import { config } from '../config.js';

/**
 * Requires a valid Firebase ID token. Attaches:
 *   req.user    { uid, email, name }
 *   req.idToken the raw token, so downstream Firestore calls run AS the user
 *               and are subject to security rules.
 */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    const payload = await verifyIdToken(token);
    req.user = {
      uid: payload.sub,
      email: payload.email || '',
      name: payload.name || payload.display_name || '',
    };
    req.idToken = token;
    next();
  } catch (e) {
    const status = e instanceof FirebaseError ? e.status : 401;
    return res.status(status).json({ error: e.message || 'Invalid or expired token' });
  }
}

export const isAdmin = (uid) => config.adminUids.includes(uid);

/** For the people who run the shop. Goes after requireAuth. */
export const requireAdmin = (req, res, next) => (isAdmin(req.user.uid) ? next() : res.status(403).json({ error: 'You don’t have access to this' }));
