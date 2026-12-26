import { Router } from 'express';
import {
  signUp,
  signIn,
  refreshIdToken,
  sendPasswordReset,
  getDoc,
  setDoc,
  createDocIfAbsent,
  verifyIdToken,
} from '../firebase.js';
import { isAdmin, requireAuth } from '../middleware/auth.js';
import { defaultProfile, normaliseSlug, slugProblem } from '../profile.js';
import { handle } from './util.js';

const router = Router();

export const USERS = 'card_users';
export const PROFILES = 'card_profiles';
export const SLUGS = 'card_slugs';

const publicUser = (u) => ({ id: u.uid, name: u.name || '', email: u.email || '', slug: u.slug || '', ...(isAdmin(u.uid) ? { admin: true } : {}) });

const session = (auth, user) => ({
  token: auth.idToken,
  refreshToken: auth.refreshToken,
  expiresIn: auth.expiresIn,
  user: publicUser(user),
});

/** Is a handle free? Public, so the sign-up form can check as you type. */
router.get(
  '/slugs/:slug',
  handle(async (req, res) => {
    const slug = normaliseSlug(req.params.slug);
    const problem = slugProblem(slug);
    if (problem) return res.json({ slug, available: false, reason: problem });
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    const [claim, me] = await Promise.all([getDoc(SLUGS, slug), token ? verifyIdToken(token).catch(() => null) : null]);
    // Someone's own earlier username is still theirs to go back to.
    const taken = claim && claim.uid !== me?.sub;
    res.json({ slug, available: !taken, reason: taken ? 'Already taken' : null });
  }),
);

router.post(
  '/auth/register',
  handle(async (req, res) => {
    const { name, email, password } = req.body || {};
    const slug = normaliseSlug(req.body?.slug);
    if (!name || !email || !password || !slug) {
      return res.status(400).json({ error: 'Name, email, password and username are required' });
    }
    const problem = slugProblem(slug);
    if (problem) return res.status(400).json({ error: problem });
    if (await getDoc(SLUGS, slug)) return res.status(409).json({ error: 'That username is already taken' });

    const auth = await signUp(email, password, name);
    const claimed = await createDocIfAbsent(SLUGS, slug, { uid: auth.uid, createdAt: new Date() }, auth.idToken);
    // Lost a race for the handle: the account exists, so let them pick another after login.
    const finalSlug = claimed ? slug : '';

    const user = { uid: auth.uid, name, email: String(email).toLowerCase(), slug: finalSlug, createdAt: new Date() };
    await setDoc(USERS, auth.uid, user, auth.idToken);
    if (finalSlug) {
      await setDoc(PROFILES, auth.uid, defaultProfile({ uid: auth.uid, slug: finalSlug, name, email }), auth.idToken);
    }
    res.status(201).json(session(auth, user));
  }),
);

router.post(
  '/auth/login',
  handle(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const auth = await signIn(email, password);
    let user = await getDoc(USERS, auth.uid, auth.idToken);
    if (!user) {
      // Account made elsewhere in this shared Firebase project: give it a Card profile record.
      user = { uid: auth.uid, name: auth.displayName || email.split('@')[0], email, slug: '', createdAt: new Date() };
      await setDoc(USERS, auth.uid, user, auth.idToken);
    }
    res.json(session(auth, user));
  }),
);

router.post(
  '/auth/refresh',
  handle(async (req, res) => {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.status(400).json({ error: 'refreshToken is required' });
    const auth = await refreshIdToken(refreshToken);
    const user = (await getDoc(USERS, auth.uid, auth.idToken)) || { uid: auth.uid };
    res.json(session(auth, user));
  }),
);

router.post(
  '/auth/forgot-password',
  handle(async (req, res) => {
    const email = String(req.body?.email || '').trim();
    if (!email.includes('@')) return res.status(400).json({ error: 'A valid email address is required' });
    await sendPasswordReset(email);
    res.json({ ok: true, message: 'If that address has an account, a reset link is on its way.' });
  }),
);

router.get(
  '/auth/me',
  requireAuth,
  handle(async (req, res) => {
    const user = await getDoc(USERS, req.user.uid, req.idToken);
    res.json({ user: publicUser(user || { uid: req.user.uid, ...req.user }) });
  }),
);

export default router;
