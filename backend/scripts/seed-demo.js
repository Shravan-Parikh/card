/**
 * seed-demo.js — create (or refresh) the demo account in the real Firebase
 * project, with a fully filled-in page, photos in Firebase Storage, and some
 * sample leads and analytics so every dashboard tab has something to show.
 *
 *   cd backend && node scripts/seed-demo.js
 *
 * Reads DEMO_EMAIL, DEMO_PASSWORD, DEMO_HANDLE from backend/.env. Safe to
 * re-run: it signs in if the account exists and overwrites the page.
 * Needs the card_* Firestore and card/ Storage rules to be published.
 */
import {
  signIn,
  signUp,
  getDoc,
  setDoc,
  addDoc,
  queryCollection,
  createDocIfAbsent,
  uploadObject,
  FirebaseError,
} from '../src/firebase.js';
import { DEMO_PROFILE } from '../src/demo.js';
import { sanitiseProfile } from '../src/profile.js';

const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
const slug = process.env.DEMO_HANDLE || 'aarav-mehta';
if (!email || !password) {
  console.error('Set DEMO_EMAIL and DEMO_PASSWORD in backend/.env');
  process.exit(1);
}

const step = (m) => console.log(`• ${m}`);

// 1. Account ------------------------------------------------------------------
let auth;
try {
  auth = await signIn(email, password);
  step(`Signed in as ${email}`);
} catch (e) {
  if (!(e instanceof FirebaseError) || e.status !== 401) throw e;
  auth = await signUp(email, password, DEMO_PROFILE.name);
  step(`Created account ${email}`);
}
const { uid, idToken } = auth;

// 2. Handle ---------------------------------------------------------------------
const existing = await getDoc('card_slugs', slug);
if (existing && existing.uid !== uid) throw new Error(`Handle "${slug}" belongs to another account`);
if (!existing) await createDocIfAbsent('card_slugs', slug, { uid, createdAt: new Date() }, idToken);
await setDoc('card_users', uid, { uid, name: DEMO_PROFILE.name, email, slug, demo: true, createdAt: new Date() }, idToken);
step(`Handle /${slug}`);

// 3. Photos → Firebase Storage --------------------------------------------------
const cache = new Map();
async function rehost(url, kind) {
  if (!url || !url.includes('images.unsplash.com')) return url;
  if (cache.has(url)) return cache.get(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const path = `card/${uid}/demo-${kind}-${cache.size + 1}.jpg`;
  const hosted = await uploadObject(path, buf, 'image/jpeg', idToken);
  cache.set(url, hosted);
  return hosted;
}

const img = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

const sections = structuredClone(DEMO_PROFILE.sections);
// The static /demo leaves out a few sections; the seeded page shows all ten.
sections.splice(3, 0, {
  id: 'banner-1', type: 'banner', enabled: true, title: 'Banner', layout: 'stack', items: [],
  imageUrl: img('photo-1589994965851-a8f479c573a9'),
  text: 'Free 15-minute first consultation',
  link: 'https://calendly.com',
});
sections.splice(6, 0, {
  id: 'videos-1', type: 'videos', enabled: true, title: 'Videos', layout: 'stack',
  items: [{ id: 'v1', title: 'Know your rights as a tenant (2 min)', url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' }],
});
for (const s of sections) {
  if (s.imageUrl) s.imageUrl = await rehost(s.imageUrl, s.type);
  for (const it of s.items || []) if (it.imageUrl) it.imageUrl = await rehost(it.imageUrl, s.type);
}
const avatarUrl = await rehost(DEMO_PROFILE.avatarUrl, 'avatar');
const coverUrl = await rehost(DEMO_PROFILE.coverUrl, 'cover');
step(`Uploaded ${cache.size} photos to Storage`);

// 4. Page ------------------------------------------------------------------------
const profile = {
  ...sanitiseProfile({ ...DEMO_PROFILE, avatarUrl, coverUrl, sections, published: true }),
  uid,
  slug,
  createdAt: new Date(),
};
await setDoc('card_profiles', uid, profile, idToken);
step(`Page saved with ${profile.sections.length} sections`);

// 5. Sample leads + analytics (only on first run) -------------------------------
const already = await queryCollection('card_leads', {
  idToken,
  where: { field: 'ownerUid', op: 'EQUAL', value: uid },
  limit: 1,
});
if (!already.length) {
  const daysAgo = (d, h = 11) => new Date(Date.now() - d * 86400000 - h * 3600000);
  const leads = [
    { name: 'Priya Shah', phone: '+91 99887 76655', email: 'priya@example.com', note: 'Need help with a rental agreement', createdAt: daysAgo(1) },
    { name: 'Rahul Verma', phone: '+91 90000 12345', email: '', note: 'Startup co-founder agreement, can we talk this week?', createdAt: daysAgo(3) },
    { name: 'Neha Iyer', phone: '', email: 'neha@example.com', note: 'Property title check in Bopal', createdAt: daysAgo(6) },
  ];
  for (const l of leads) await addDoc('card_leads', { ownerUid: uid, ...l });

  const targets = ['WhatsApp', 'Book a consultation', 'LinkedIn', 'Instagram', 'Fee schedule (PDF)', 'Pay fees (UPI)'];
  const events = [];
  for (let d = 0; d < 30; d++) {
    const views = 2 + Math.floor(Math.random() * 7);
    for (let i = 0; i < views; i++) {
      const r = Math.random();
      events.push({ type: 'view', target: '', source: r < 0.6 ? 'nfc' : r < 0.8 ? 'qr' : 'link', at: daysAgo(d, Math.random() * 10) });
      if (Math.random() < 0.5) events.push({ type: 'click', target: targets[Math.floor(Math.random() ** 2 * targets.length)], source: '', at: daysAgo(d, Math.random() * 10) });
      if (Math.random() < 0.15) events.push({ type: 'save', target: '', source: '', at: daysAgo(d, Math.random() * 10) });
    }
  }
  for (const l of leads) events.push({ type: 'lead', target: '', source: '', at: l.createdAt });
  for (let i = 0; i < events.length; i += 20) {
    await Promise.all(events.slice(i, i + 20).map((e) => addDoc('card_events', { ownerUid: uid, ...e })));
  }
  step(`Added ${leads.length} sample leads and ${events.length} sample events`);
} else {
  step('Sample leads/events already present, left as is');
}

console.log(`\nDone. Page: /${slug}  ·  Sign in with DEMO_EMAIL / DEMO_PASSWORD from backend/.env`);
