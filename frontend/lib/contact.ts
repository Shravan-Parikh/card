import { profileUrl, track, vcardUrl } from './api';
import type { Profile } from './types';

/**
 * Android browsers can hand over to the phone's own "New contact" screen, already
 * filled in. In-app browsers (Instagram, Facebook) can't, so they keep the file.
 */
const canOpenContacts = (ua: string) =>
  /Android/.test(ua) && /Chrome\/|SamsungBrowser\//.test(ua) && !/; wv\)|FBAN|FBAV|Instagram/.test(ua);

/** An address that opens "New contact". If the phone refuses it, the browser loads the file instead. */
export function contactIntent(p: Profile): string {
  const extras: Record<string, string> = {
    name: p.name,
    phone: p.phone,
    email: p.email,
    company: p.company,
    job_title: p.headline,
    postal: p.address,
    notes: profileUrl(p.slug),
    browser_fallback_url: `${vcardUrl(p.slug)}&counted=1`,
  };
  const filled = Object.entries(extras)
    .filter(([, v]) => v)
    .map(([k, v]) => `S.${k}=${encodeURIComponent(v)};`)
    .join('');
  return `intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.dir/contact;${filled}end`;
}

/** Tap handler for Save contact. Elsewhere the plain link does the job: iPhones show the contact card. */
export function openContact(e: React.MouseEvent, p: Profile) {
  if (!canOpenContacts(navigator.userAgent)) return;
  e.preventDefault();
  track(p.slug, 'save');
  window.location.href = contactIntent(p);
}
