/**
 * Photos live in Firebase Storage in the US and take over a second to reach
 * India. /media serves them from our own server, which keeps a copy in memory.
 * File names contain a random id and never change, so browsers can keep them too.
 */
export const MEDIA_BUCKET = 'thrift-store-16ada.firebasestorage.app';
const PREFIX = `https://firebasestorage.googleapis.com/v0/b/${MEDIA_BUCKET}/o/`;

/** Our fast address for one of our own uploads; anything else is returned as it is. */
export function media(url: string) {
  if (!url.startsWith(PREFIX)) return url;
  const path = decodeURIComponent(url.slice(PREFIX.length).split('?')[0]);
  return /^card\/[\w-]+\/[\w-]+\.(jpg|png|webp|gif)$/.test(path) ? `/media/${path}` : url;
}

export const mediaSource = (path: string) => `${PREFIX}${encodeURIComponent(path)}?alt=media`;
