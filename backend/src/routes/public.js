/**
 * Public routes: what a phone that tapped the card talks to. No sign-in.
 * Firestore calls carry no token, so only what the rules make public is reachable.
 */
import { Router } from 'express';
import { getDoc, addDoc, FirebaseError } from '../firebase.js';
import { normaliseSlug, publicProfile } from '../profile.js';
import { DEMO_PROFILE } from '../demo.js';
import { PROFILES, SLUGS } from './auth.js';
import { LEADS, EVENTS } from './me.js';
import { handle } from './util.js';

const router = Router();

/** slug → { uid, profile }, or null when missing or unpublished. */
async function resolve(rawSlug) {
  const slug = normaliseSlug(rawSlug);
  if (slug === 'demo') return { uid: null, profile: DEMO_PROFILE };
  const ref = await getDoc(SLUGS, slug);
  if (!ref?.uid) return null;
  try {
    const profile = await getDoc(PROFILES, ref.uid);
    if (!profile || profile.published === false) return null;
    return { uid: ref.uid, profile };
  } catch (e) {
    // Rules deny reads of unpublished profiles: treat as not found.
    if (e instanceof FirebaseError && e.status === 403) return null;
    throw e;
  }
}

router.get(
  '/:slug',
  handle(async (req, res) => {
    const found = await resolve(req.params.slug);
    if (!found) return res.status(404).json({ error: 'Profile not found' });
    res.set('Cache-Control', 'no-store');
    res.json({ profile: publicProfile(found.profile) });
  }),
);

// --- Save contact (vCard 3.0) ----------------------------------------------

const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

async function photoLine(url) {
  if (!url) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = (r.headers.get('content-type') || '').toLowerCase();
    if (!r.ok || !type.startsWith('image/')) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 700_000) return null;
    const fmt = type.includes('png') ? 'PNG' : 'JPEG';
    return `PHOTO;ENCODING=b;TYPE=${fmt}:${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

function socialUrl(network, value) {
  const v = String(value || '').trim();
  if (/^https?:/i.test(v)) return v;
  return null;
}

router.get(
  '/:slug/vcard',
  handle(async (req, res) => {
    const found = await resolve(req.params.slug);
    if (!found) return res.status(404).json({ error: 'Profile not found' });
    const p = found.profile;
    const [first, ...rest] = String(p.name || '').replace(/^(Adv\.|Dr\.|Mr\.|Ms\.|Mrs\.)\s+/i, '').split(' ');
    const pageUrl = `${req.query.origin || ''}/${p.slug}`;

    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${esc(rest.join(' '))};${esc(first)};;;`,
      `FN:${esc(p.name)}`,
      p.company && `ORG:${esc(p.company)}`,
      p.headline && `TITLE:${esc(p.headline)}`,
      p.phone && `TEL;TYPE=CELL:${esc(p.phone)}`,
      p.email && `EMAIL;TYPE=INTERNET:${esc(p.email)}`,
      p.website && `URL:${esc(p.website)}`,
      /^https?:/.test(pageUrl) && `URL;TYPE=Card:${esc(pageUrl)}`,
      p.address && `ADR;TYPE=WORK:;;${esc(p.address)};;;;`,
    ];
    for (const s of p.sections || []) {
      if (s.type === 'about' && s.enabled && s.text) lines.push(`NOTE:${esc(s.text)}`);
      if (s.type === 'social' && s.enabled) {
        for (const it of s.items || []) {
          const u = socialUrl(it.network, it.value);
          if (u) lines.push(`X-SOCIALPROFILE;TYPE=${it.network}:${esc(u)}`);
        }
      }
    }
    lines.push(await photoLine(p.avatarUrl), 'END:VCARD');

    if (found.uid && !req.query.counted) {
      addDoc(EVENTS, { ownerUid: found.uid, type: 'save', target: '', source: '', at: new Date() }).catch(() => {});
    }
    const filename = `${(p.slug || 'contact').replace(/[^a-z0-9-]/gi, '')}.vcf`;
    res.set('Content-Type', 'text/vcard; charset=utf-8');
    // Inline, so iPhones show the contact card with its save button instead of downloading a file.
    res.set('Content-Disposition', `inline; filename="${filename}"`);
    res.send(lines.filter(Boolean).join('\r\n'));
  }),
);

// --- Lead capture ("Connect") -------------------------------------------------

router.post(
  '/:slug/leads',
  handle(async (req, res) => {
    const b = req.body || {};
    const name = String(b.name || '').trim().slice(0, 80);
    const phone = String(b.phone || '').trim().slice(0, 30);
    const email = String(b.email || '').trim().slice(0, 120);
    const note = String(b.note || '').trim().slice(0, 500);
    if (!name || (!phone && !email)) {
      return res.status(400).json({ error: 'Add your name and a phone number or email' });
    }
    const found = await resolve(req.params.slug);
    if (!found) return res.status(404).json({ error: 'Profile not found' });
    if (!found.uid) return res.status(201).json({ ok: true, demo: true });

    await addDoc(LEADS, { ownerUid: found.uid, name, phone, email, note, createdAt: new Date() });
    addDoc(EVENTS, { ownerUid: found.uid, type: 'lead', target: '', source: '', at: new Date() }).catch(() => {});
    res.status(201).json({ ok: true });
  }),
);

// --- Analytics beacons --------------------------------------------------------

router.post(
  '/:slug/events',
  handle(async (req, res) => {
    const type = ['view', 'click', 'save'].includes(req.body?.type) ? req.body.type : null;
    if (!type) return res.status(400).json({ error: 'Unknown event' });
    const found = await resolve(req.params.slug);
    if (!found?.uid) return res.status(204).end();
    const source = ['nfc', 'qr', 'link'].includes(req.body?.source) ? req.body.source : 'link';
    await addDoc(EVENTS, {
      ownerUid: found.uid,
      type,
      target: String(req.body?.target || '').slice(0, 120),
      source,
      at: new Date(),
    });
    res.status(204).end();
  }),
);

export default router;
