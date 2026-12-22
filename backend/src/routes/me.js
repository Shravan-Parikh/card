/**
 * Owner routes: the signed-in user's own profile, handle, uploads, leads and
 * stats. Every Firestore/Storage call runs with the user's ID token.
 */
import express, { Router } from 'express';
import { randomUUID } from 'node:crypto';
import {
  getDoc,
  setDoc,
  deleteDoc,
  createDocIfAbsent,
  queryCollection,
  uploadObject,
} from '../firebase.js';
import { requireAuth } from '../middleware/auth.js';
import { defaultProfile, normaliseSlug, sanitiseProfile, slugProblem } from '../profile.js';
import { USERS, PROFILES, SLUGS } from './auth.js';
import { handle } from './util.js';

const router = Router();
router.use(requireAuth);

export const LEADS = 'card_leads';
export const EVENTS = 'card_events';

// --- Profile ----------------------------------------------------------------

router.get(
  '/profile',
  handle(async (req, res) => {
    const profile = await getDoc(PROFILES, req.user.uid, req.idToken);
    res.json({ profile: profile || null });
  }),
);

router.put(
  '/profile',
  handle(async (req, res) => {
    const existing = await getDoc(PROFILES, req.user.uid, req.idToken);
    if (!existing) return res.status(409).json({ error: 'Pick a username first' });
    const clean = sanitiseProfile(req.body?.profile || {});
    const saved = await setDoc(PROFILES, req.user.uid, clean, req.idToken);
    res.json({ profile: { ...existing, ...saved } });
  }),
);

/** Claim or change the handle (the part after the domain in the card's URL). */
router.put(
  '/slug',
  handle(async (req, res) => {
    const slug = normaliseSlug(req.body?.slug);
    const problem = slugProblem(slug);
    if (problem) return res.status(400).json({ error: problem });

    const user = (await getDoc(USERS, req.user.uid, req.idToken)) || {};
    if (user.slug === slug) return res.json({ slug });

    const claimed = await createDocIfAbsent(SLUGS, slug, { uid: req.user.uid, createdAt: new Date() }, req.idToken);
    if (!claimed) return res.status(409).json({ error: 'That username is already taken' });
    if (user.slug) await deleteDoc(SLUGS, user.slug, req.idToken).catch(() => {});

    await setDoc(USERS, req.user.uid, { slug }, req.idToken);
    const profile = await getDoc(PROFILES, req.user.uid, req.idToken);
    if (profile) await setDoc(PROFILES, req.user.uid, { slug }, req.idToken);
    else {
      await setDoc(
        PROFILES,
        req.user.uid,
        defaultProfile({ uid: req.user.uid, slug, name: user.name || req.user.name, email: user.email || req.user.email }),
        req.idToken,
      );
    }
    res.json({ slug });
  }),
);

// --- Uploads (Firebase Storage) ----------------------------------------------

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

router.post(
  '/uploads',
  express.raw({ type: Object.keys(ALLOWED), limit: '10mb' }),
  handle(async (req, res) => {
    const type = String(req.headers['content-type'] || '').split(';')[0];
    const ext = ALLOWED[type];
    if (!ext || !Buffer.isBuffer(req.body) || !req.body.length) {
      return res.status(400).json({ error: 'Send an image (JPG, PNG, WebP, GIF) or PDF, up to 10 MB' });
    }
    const kind = String(req.query.kind || 'misc').replace(/[^a-z]/g, '').slice(0, 20) || 'misc';
    const path = `card/${req.user.uid}/${kind}-${randomUUID()}.${ext}`;
    const url = await uploadObject(path, req.body, type, req.idToken);
    res.status(201).json({ url });
  }),
);

// --- Leads ---------------------------------------------------------------------

router.get(
  '/leads',
  handle(async (req, res) => {
    // Single-field filter, sorted here, so no composite index is needed.
    const leads = await queryCollection(LEADS, {
      idToken: req.idToken,
      where: { field: 'ownerUid', op: 'EQUAL', value: req.user.uid },
      limit: 500,
    });
    leads.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    res.json({ leads });
  }),
);

router.delete(
  '/leads/:id',
  handle(async (req, res) => {
    await deleteDoc(LEADS, req.params.id, req.idToken);
    res.json({ ok: true });
  }),
);

// --- Stats -------------------------------------------------------------------

router.get(
  '/stats',
  handle(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 90);
    const events = await queryCollection(EVENTS, {
      idToken: req.idToken,
      where: { field: 'ownerUid', op: 'EQUAL', value: req.user.uid },
      limit: 5000,
    });
    const since = Date.now() - days * 86400000;
    const recent = events.filter((e) => Date.parse(e.at) >= since);

    const totals = { view: 0, click: 0, save: 0, lead: 0 };
    const byDay = {};
    const links = {};
    const sources = { nfc: 0, qr: 0, link: 0 };
    for (let i = days - 1; i >= 0; i--) {
      byDay[new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)] = { view: 0, click: 0 };
    }
    for (const e of recent) {
      if (e.type in totals) totals[e.type] += 1;
      const day = String(e.at).slice(0, 10);
      if (byDay[day] && (e.type === 'view' || e.type === 'click')) byDay[day][e.type] += 1;
      if (e.type === 'click' && e.target) links[e.target] = (links[e.target] || 0) + 1;
      if (e.type === 'view') sources[e.source in sources ? e.source : 'link'] += 1;
    }
    res.json({
      days,
      totals,
      sources,
      series: Object.entries(byDay).map(([day, v]) => ({ day, ...v })),
      topLinks: Object.entries(links)
        .map(([target, count]) => ({ target, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    });
  }),
);

export default router;
