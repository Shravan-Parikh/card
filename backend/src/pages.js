/**
 * pages.js — finds the page behind a username, from memory whenever possible.
 *
 * The database is in the US, so each lookup costs a tapped phone one or two
 * seconds. A page is kept here once found, answered instantly, and refreshed in
 * the background when it is over a minute old. Saving a page updates it at once.
 */
import { getDoc, queryCollection, serverToken, FirebaseError } from './firebase.js';
import { normaliseSlug } from './profile.js';
import { DEMO_PROFILE } from './demo.js';

const PROFILES = 'card_profiles';
const SLUGS = 'card_slugs';
const FRESH_MS = 60_000;
const MAX = 2000;
/** slug → { found, at }. `found` is null for a username nobody has, or a hidden page. */
const kept = new Map();
const loading = new Map();

function keep(slug, found) {
  kept.delete(slug);
  kept.set(slug, { found, at: Date.now() });
  if (kept.size > MAX) kept.delete(kept.keys().next().value);
  return found;
}

async function lookUp(slug) {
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

function load(slug) {
  let job = loading.get(slug);
  if (!job) {
    const began = Date.now();
    job = lookUp(slug)
      // A save that landed while we were reading is newer than what we read.
      .then((found) => ((kept.get(slug)?.at ?? 0) > began ? kept.get(slug).found : keep(slug, found)))
      .finally(() => loading.delete(slug));
    loading.set(slug, job);
  }
  return job;
}

/** slug → { uid, profile }, or null when missing or unpublished. */
export async function findPage(rawSlug) {
  const slug = normaliseSlug(rawSlug);
  if (slug === 'demo') return { uid: null, profile: DEMO_PROFILE };
  const hit = kept.get(slug);
  // "Not found" is always checked again: the username may have just been claimed.
  if (!hit?.found) return load(slug);
  if (Date.now() - hit.at > FRESH_MS) load(slug).catch(() => {});
  return hit.found;
}

/** The owner just saved: visitors get this version from now on. */
export function pageSaved(uid, profile) {
  if (profile?.slug) keep(profile.slug, profile.published === false ? null : { uid, profile });
}

/**
 * Fetch everyone's page as the server starts, so a tap that wakes it up doesn't
 * also have to wait for the database. Needs the server's own identity, so it does
 * nothing on a developer's machine.
 */
export async function loadPages() {
  const profiles = await queryCollection(PROFILES, { idToken: await serverToken(), orderBy: { field: 'updatedAt' }, limit: 500 });
  for (const p of profiles) if (p.slug && !kept.has(p.slug)) pageSaved(p.uid || p.id, p);
  return profiles.length;
}
