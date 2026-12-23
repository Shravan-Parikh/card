'use client';

import { useState } from 'react';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import CardControls, { SideSwitch } from '@/components/CardControls';
import MetalCard from '@/components/MetalCard';
import { SiteHeader } from '@/components/Site';
import { profileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { toHandle, type Side } from '@/lib/card';
import { toneFor, useStoredCard } from '@/lib/useCard';

export default function DesignPage() {
  const [design, setDesign, fade] = useStoredCard();
  const [side, setSide] = useState<Side>('front');
  const { user } = useAuth();
  const router = useRouter();
  const handle = user?.slug || toHandle(design.name) || 'you';

  return (
    <div data-tone={toneFor(design)} className={clsx('flex min-h-[100svh] flex-col', fade)}>
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1400px] flex-1 px-5 pb-10 sm:px-10 lg:grid-cols-[1fr_360px] lg:gap-14">
        <div className={clsx('sticky top-0 z-10 flex h-[46svh] flex-col bg-ground lg:h-[calc(100svh-120px)] lg:bg-transparent', fade)}>
          <MetalCard design={design} url={`${profileUrl(handle)}?src=qr`} side={side} onSide={setSide} pose="flat" className="min-h-0 flex-1" />
          <div className="flex justify-center py-4">
            <SideSwitch side={side} onChange={setSide} />
          </div>
        </div>
        <form
          className="flex flex-col justify-center pt-4 lg:pt-0"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(user ? '/dashboard?tab=card&from=design' : '/signup');
          }}
        >
          <h1 className="mb-8 text-4xl font-medium tracking-[-0.04em]">Your card</h1>
          <CardControls design={design} onChange={setDesign} onSide={setSide} />
          <button className="btn-solid mt-9 h-[52px] w-full text-base" disabled={!design.name.trim()}>
            {user ? 'Save to my account' : 'Next: your page'} <ArrowRight size={18} />
          </button>
          <p className="mt-3 text-sm text-dim">Ordering isn’t open yet. Your design is saved on this device.</p>
        </form>
      </main>
    </div>
  );
}
