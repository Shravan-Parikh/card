'use client';

import { useState } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FinishPicker, SideSwitch } from '@/components/CardControls';
import { Mark } from '@/components/Logo';
import MetalCard from '@/components/MetalCard';
import PhoneFrame from '@/components/PhoneFrame';
import { SiteFooter, SiteHeader } from '@/components/Site';
import { profileUrl } from '@/lib/api';
import { NAME_MAX, toHandle, type Side } from '@/lib/card';
import { SAMPLE } from '@/lib/sample';
import { toneFor, useStoredCard } from '@/lib/useCard';

export default function Landing() {
  const [design, setDesign, fade] = useStoredCard();
  const [side, setSide] = useState<Side>('front');

  return (
    <div data-tone={toneFor(design)} className={clsx('overflow-hidden', fade)}>
      {/* The first screen is the product: type, and the card is engraved. */}
      <section className="flex min-h-[100svh] flex-col">
        <SiteHeader />
        <h1 className="text-balance mx-auto w-full max-w-[1400px] px-5 pt-4 text-[clamp(2.75rem,8vw,7rem)] font-medium leading-[0.95] tracking-[-0.05em] sm:px-10">
          Your name, in metal.
        </h1>
        <MetalCard design={design} url={`${profileUrl(toHandle(design.name) || 'you')}?src=qr`} side={side} onSide={setSide} className="min-h-[300px] w-full flex-1" />
        <div className="mx-auto grid w-full max-w-[1400px] items-end gap-x-10 gap-y-5 px-5 pb-8 sm:px-10 sm:pb-10 lg:grid-cols-[1fr_auto_auto]">
          <label className="block">
            <span className="sr-only">Your name</span>
            <input
              className="w-full border-b border-fg/25 bg-transparent pb-3 text-3xl font-medium tracking-[-0.03em] outline-none transition-colors placeholder:text-dim/70 focus:border-fg sm:text-4xl"
              placeholder="Type your name"
              autoComplete="name"
              maxLength={NAME_MAX}
              value={design.name}
              onChange={(e) => {
                setDesign({ ...design, name: e.target.value });
                setSide('front');
              }}
            />
          </label>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <FinishPicker value={design.finish} onChange={(finish) => setDesign({ ...design, finish })} />
            <SideSwitch side={side} onChange={setSide} />
          </div>
          <Link href="/design" className="btn-solid h-[52px] px-7 text-base">
            Design your card <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1400px] items-center gap-16 px-5 py-28 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:py-40">
        <div>
          <h2 className="text-[clamp(2.25rem,5vw,4.5rem)] font-medium leading-[1] tracking-[-0.045em]">
            Tap it on a phone.
            <br />
            <span className="text-dim">Your page opens.</span>
          </h2>
          <p className="mt-8 max-w-[34ch] text-lg leading-relaxed text-dim">
            Your number, your links, your work. One button saves you to their contacts. They don’t need an app.
          </p>
        </div>
        <PhoneFrame profile={SAMPLE} />
      </section>

      <section className="mx-auto max-w-[1400px] px-5 pb-28 sm:px-10 lg:pb-40">
        <h2 className="text-[clamp(2.25rem,5vw,4.5rem)] font-medium leading-[1] tracking-[-0.045em]">
          New job, new number?
          <br />
          <span className="text-dim">Edit your page. Keep the card.</span>
        </h2>
      </section>

      <section className="relative mx-auto max-w-[1400px] px-5 sm:px-10">
        <div className="flex flex-col items-start justify-between gap-10 border-t border-fg/15 py-14 sm:flex-row sm:items-center">
          <Mark size={120} />
          <Link href="/design" className="btn-solid h-[52px] px-7 text-base">
            Design your card <ArrowRight size={18} />
          </Link>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
