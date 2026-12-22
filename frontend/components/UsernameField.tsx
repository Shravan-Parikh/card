'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

/** Lowercase letters, numbers and dashes. Fixes what's typed instead of rejecting it. */
const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-/, '').slice(0, 30);

export default function UsernameField({
  value,
  onChange,
  current,
}: {
  value: string;
  onChange: (v: string) => void;
  /** The owner's existing username, which is always fine to keep. */
  current?: string;
}) {
  const [check, setCheck] = useState<{ available: boolean; reason: string | null } | null>(null);

  useEffect(() => {
    setCheck(null);
    if (value.length < 3 || value.endsWith('-') || value === current) return;
    let stale = false;
    const t = setTimeout(() => {
      api.slugAvailable(value).then((r) => !stale && setCheck(r)).catch(() => {});
    }, 350);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [value, current]);

  return (
    <label className="block">
      <span className="label">Username</span>
      <input
        className="input"
        required
        minLength={3}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(clean(e.target.value))}
        onBlur={() => value.endsWith('-') && onChange(value.slice(0, -1))}
      />
      <span role="status" className={`mt-1.5 block text-sm ${check ? (check.available ? 'text-good' : 'text-bad') : 'text-dim'}`}>
        {check ? (check.available ? 'Available' : check.reason) : 'This username will be used as your link alias.'}
      </span>
    </label>
  );
}
