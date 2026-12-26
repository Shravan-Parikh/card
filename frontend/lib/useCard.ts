'use client';

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CARD, FINISHES, loadCard, storeCard, type CardDesign } from './card';

/** The visitor's card design, remembered on this device between pages. */
export function useStoredCard() {
  const [design, setDesign] = useState<CardDesign>(DEFAULT_CARD);
  useEffect(() => {
    const saved = loadCard();
    if (saved) setDesign(saved);
  }, []);
  // Fade between finishes only once someone picks one, not while restoring a saved design.
  const [touched, setTouched] = useState(false);
  const change = useCallback((d: CardDesign) => {
    setTouched(true);
    setDesign(d);
    storeCard(d);
  }, []);
  return [design, change, touched ? 'transition-colors duration-700' : ''] as const;
}

/** The page wears the finish the card doesn't, so the card always stands out. */
export const toneFor = (d: CardDesign) => (FINISHES[d.finish].dark ? 'silver' : 'black');
