'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { ArrowRight, Shuffle } from 'lucide-react';
import { FinishPicker, SideSwitch } from '@/components/CardControls';
import CardFace from '@/components/CardFace';
import { Mark } from '@/components/Logo';
import MetalCard from '@/components/MetalCard';
import PhoneFrame from '@/components/PhoneFrame';
import { SiteFooter, SiteHeader } from '@/components/Site';
import { surprise } from '@/components/studio/DesignPicker';
import { profileUrl } from '@/lib/api';
import { NAME_MAX, loadCard, toHandle, type CardDesign, type Side } from '@/lib/card';
import { DESIGNS, findDesign, wear, type Design } from '@/lib/card/designs';
import { SAMPLE } from '@/lib/sample';
import { toneFor, useStoredCard } from '@/lib/useCard';

const pick = (ids: string) => ids.split(' ').map(findDesign).filter(Boolean) as Design[];
/** Worn in turn by the card at the top until someone touches it. */
const TOUR = pick('supremo eclipse banknote peacock op-art your-print sunflower signed');
const WALL = pick(
  'saturn jaali billboard pulsar honeycomb your-voice kyoto splash dune-sea bauhaus thin-moon motherboard big-top flower-of-life tiger outrun topo grand-hotel fern checkered-ball copperplate mission-peak kolam piano-bar',
).slice(0, 20);

const BIG = 'text-[clamp(2.25rem,5vw,4.5rem)] font-medium leading-[1] tracking-[-0.045em]';

export default function Landing() {
  const [design, setDesign, fade] = useStoredCard();
  const [side, setSide] = useState<Side>('front');
  const [touring, setTouring] = useState(false);
  const url = `${profileUrl(toHandle(design.name) || 'you')}?src=qr`;

  // A first-time visitor sees the card change clothes. It stops the moment they do anything to it.
  const [tour, setTour] = useState(0);
  useEffect(() => {
    if (!loadCard() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setTouring(true);
  }, []);
  useEffect(() => {
    if (!touring) return;
    const id = setInterval(() => document.visibilityState === 'visible' && window.scrollY < window.innerHeight * 0.6 && setTour((t) => t + 1), 4200);
    return () => clearInterval(id);
  }, [touring]);
  const shown = useMemo(() => (touring ? wear(design, TOUR[tour % TOUR.length]) : design), [touring, tour, design]);

  const change = (d: CardDesign) => {
    setTouring(false);
    setDesign(d);
  };
  const base = useDeferredValue(design);

  return (
    <div data-tone={toneFor(shown)} className={clsx('overflow-hidden', touring ? 'transition-colors duration-700' : fade)}>
      {/* The first screen is the product: type, and it's on the card. */}
      <section className="flex min-h-[100svh] flex-col">
        <SiteHeader />
        <h1 className="text-balance mx-auto w-full max-w-[1400px] px-5 pt-4 text-[clamp(2.75rem,8vw,7rem)] font-medium leading-[0.95] tracking-[-0.05em] sm:px-10">
          Your name, in metal.
        </h1>
        <MetalCard design={shown} url={url} side={side} onSide={setSide} twirl className="min-h-[280px] w-full flex-1" />
        <div className="mx-auto grid w-full max-w-[1400px] items-end gap-x-10 gap-y-4 px-5 pb-8 sm:px-10 sm:pb-10 lg:grid-cols-[1fr_auto_auto] [&>*]:min-w-0">
          <label className="block">
            <span className="sr-only">Your name</span>
            <input
              className="w-full border-b border-fg/25 bg-transparent pb-3 text-3xl font-medium tracking-[-0.03em] outline-none transition-colors placeholder:text-dim/70 focus:border-fg sm:text-4xl"
              placeholder="Type your name"
              autoComplete="name"
              maxLength={NAME_MAX}
              value={design.name}
              onChange={(e) => {
                // Keep whichever design was on show when they started typing.
                change({ ...shown, name: e.target.value });
                setSide('front');
              }}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
            <FinishPicker design={shown} onChange={change} />
            <SideSwitch side={side} onChange={setSide} />
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button
              type="button"
              onClick={() => {
                change(surprise(shown));
                setSide('front');
              }}
              className="btn-line h-[52px] px-4 text-base sm:px-5"
            >
              <Shuffle size={17} /> Try another
            </button>
            <Link href="/design" onClick={() => change(shown)} className="btn-solid h-[52px] px-4 text-base sm:px-7">
              Design yours <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 pt-20 sm:px-10 lg:pt-32">
        <h2 className={BIG}>
          {DESIGNS.length} designs.
          <br />
          <span className="text-dim">{design.name.trim() ? 'Your name is already on them.' : 'Your name goes on any of them.'}</span>
        </h2>
        <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 sm:gap-5 lg:mt-16 lg:grid-cols-4">
          {WALL.map((d, i) => (
            <Link key={d.id} href={`/design?d=${d.id}`} aria-label={`Start with ${d.name}`} className={clsx('block transition-transform duration-300 hover:-translate-y-1', i >= 12 && 'hidden sm:block')}>
              <CardFace design={wear(base, d)} px={620} />
            </Link>
          ))}
        </div>
        <Link href="/design" className="btn-line mt-10 h-[52px] px-7 text-base">
          See them all <ArrowRight size={18} />
        </Link>
      </section>

      <section className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 pt-28 sm:px-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:pt-40">
        <div>
          <h2 className={BIG}>
            Change anything.
            <br />
            <span className="text-dim">Front and back.</span>
          </h2>
          <p className="mt-8 max-w-[38ch] text-lg leading-relaxed text-dim">
            Your logo, your tagline, 26 kinds of lettering, 8 metals. The back carries a QR code for phones that can’t read a tap, in the style and place you choose.
          </p>
          <Link href="/design?step=back" className="btn-line mt-8 h-[52px] px-7 text-base">
            Style the back <ArrowRight size={18} />
          </Link>
        </div>
        <CardFace design={shown} side="back" url={url} px={1300} />
      </section>

      <section className="mx-auto grid max-w-[1400px] items-center gap-16 px-5 py-28 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:py-40">
        <div>
          <h2 className={BIG}>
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
        <h2 className={BIG}>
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
