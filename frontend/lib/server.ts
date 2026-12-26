/** server.ts — what the web server keeps ready so a tapped page opens at once. Server only. */
import { API_BASE } from './api';
import { media, mediaSource } from './media';
import type { Profile } from './types';

export const profileTag = (slug: string) => `profile:${slug.toLowerCase()}`;

/**
 * A page is answered from this server's own copy. After a minute the copy is
 * refreshed in the background, so nobody waits for the database.
 */
export async function loadProfile(slug: string): Promise<Profile | null> {
  const res = await fetch(`${API_BASE}/public/${encodeURIComponent(slug.toLowerCase())}?soft=1`, {
    next: { revalidate: 60, tags: [profileTag(slug)] },
  }).catch(() => null);
  if (!res?.ok) return null;
  return (await res.json()).profile as Profile | null;
}

// --- Photos ---------------------------------------------------------------------

type File = { body: ArrayBuffer; type: string };
const MAX_BYTES = 96 * 1024 * 1024;
const files = new Map<string, File>();
const loading = new Map<string, Promise<File | null>>();
let held = 0;

async function download(path: string): Promise<File | null> {
  const res = await fetch(mediaSource(path), { cache: 'no-store' }).catch(() => null);
  const type = res?.headers.get('content-type') || '';
  if (!res?.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
  const file = { body: await res.arrayBuffer(), type };
  files.set(path, file);
  held += file.body.byteLength;
  // Oldest out first once the memory set aside for photos is full.
  for (const [k, f] of files) {
    if (held <= MAX_BYTES) break;
    files.delete(k);
    held -= f.body.byteLength;
  }
  return file;
}

export async function readMedia(path: string): Promise<File | null> {
  if (!/^card\/[\w-]+\/[\w-]+\.(jpg|png|webp|gif)$/.test(path)) return null;
  const kept = files.get(path);
  if (kept) return kept;
  let job = loading.get(path);
  if (!job) {
    job = download(path).finally(() => loading.delete(path));
    loading.set(path, job);
  }
  return job;
}

/** Fetch the photos at the top of a page before anyone asks for them. */
export const warmMedia = (p: Profile) =>
  Promise.all(
    [p.avatarUrl, p.coverUrl]
      .map((u) => media(u || ''))
      .filter((u) => u.startsWith('/media/'))
      .map((u) => readMedia(u.slice('/media/'.length))),
  );
