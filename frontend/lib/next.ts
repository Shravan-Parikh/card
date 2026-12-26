import { useEffect, useState } from 'react';
import { loadCard } from './card';

/** Pages that ask someone to sign in and then carry on. Nothing else is accepted from the address bar. */
const PLACES = ['/order', '/orders', '/admin'];

function wanted() {
  const to = new URLSearchParams(window.location.search).get('next') || '';
  return PLACES.includes(to) ? to : '';
}

/** Where to go once signed in. */
export const afterSignIn = (otherwise?: string) => wanted() || otherwise || (loadCard() ? '/dashboard?tab=card&from=design' : '/dashboard');

/** Keeps the destination when switching between signing in and signing up. */
export function useNextQuery() {
  const [q, setQ] = useState('');
  useEffect(() => {
    const to = wanted();
    if (to) setQ(`?next=${to}`);
  }, []);
  return q;
}
