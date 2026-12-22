import type { Profile } from './types';

/** Small browser-storage helpers. Storage can be full or blocked, and that must never break the page. */
export function keep(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or full: it just won't survive a reload */
  }
}

export function kept<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function forget(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* nothing stored */
  }
}

// --- Unsaved page edits, one per account -------------------------------------

export interface KeptDraft {
  /** The page as last saved, when these edits were made. */
  base: Profile;
  draft: Profile;
}

export const draftKey = (userId: string) => `supremo_draft_${userId}`;

/**
 * Lay the owner's edits over the page as the server has it now. Only fields they
 * changed are carried across, so an old draft can't undo a newer save made elsewhere.
 */
export function applyEdits(server: Profile, { base, draft }: KeptDraft): Profile {
  const out: Record<string, unknown> = { ...server };
  const from = base as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(draft)) {
    if (k !== 'slug' && k !== 'updatedAt' && JSON.stringify(v) !== JSON.stringify(from[k])) out[k] = v;
  }
  return out as unknown as Profile;
}
