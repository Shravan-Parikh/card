'use client';

import { useState } from 'react';
import CardControls, { SideSwitch } from '@/components/CardControls';
import MetalCard from '@/components/MetalCard';
import { profileUrl } from '@/lib/api';
import type { CardDesign, Side } from '@/lib/card';
import { toneFor } from '@/lib/useCard';

/** The physical card, designed against the owner's real link. Saved with the rest of the page. */
export default function CardTab({ slug, design, onChange }: { slug: string; design: CardDesign; onChange: (d: CardDesign) => void }) {
  const [side, setSide] = useState<Side>('front');
  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_340px]">
      <div data-tone={toneFor(design)} className="flex h-[340px] flex-col rounded-3xl transition-colors duration-700 sm:h-[480px] xl:h-[620px]">
        <MetalCard design={design} url={`${profileUrl(slug)}?src=qr`} side={side} onSide={setSide} pose="flat" className="min-h-0 flex-1" />
        <div className="flex justify-center pb-5">
          <SideSwitch side={side} onChange={setSide} />
        </div>
      </div>
      <div>
        <CardControls design={design} onChange={onChange} onSide={setSide} />
        <p className="mt-8 text-sm text-dim">Ordering isn’t open yet. Save now and this is the design we’ll engrave.</p>
      </div>
    </div>
  );
}
