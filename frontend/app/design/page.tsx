'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/Site';
import Studio, { STEPS, type Step } from '@/components/studio/Studio';
import { profileUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DEFAULT_CARD, loadCard, toHandle } from '@/lib/card';
import { findDesign, wear } from '@/lib/card/designs';
import { toneFor, useStoredCard } from '@/lib/useCard';

export default function DesignPage() {
  const [design, setDesign, fade] = useStoredCard();
  const [step, setStep] = useState<Step>('designs');
  const { user } = useAuth();
  const router = useRouter();
  const handle = user?.slug || toHandle(design.name) || 'you';

  // /design?d=mandala opens wearing that design. /design?step=back opens on that step.
  useEffect(() => {
    const sync = () => {
      const q = new URLSearchParams(window.location.search);
      const s = q.get('step') as Step;
      setStep(STEPS.includes(s) ? s : 'designs');
      const d = findDesign(q.get('d') || '');
      if (d) {
        setDesign(wear(loadCard() || DEFAULT_CARD, d));
        window.history.replaceState(null, '', '/design');
      }
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [setDesign]);
  const open = (s: Step) => {
    if (s !== step) window.history.replaceState(null, '', s === 'designs' ? '/design' : `/design?step=${s}`);
    setStep(s);
  };

  const go = () => (design.name.trim() ? router.push('/order') : open('words'));

  return (
    <div data-tone={toneFor(design)} className={clsx('flex min-h-[100svh] flex-col', fade)}>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-5 pb-24 sm:px-10 lg:pb-0">
        <h1 className="sr-only">Design your card</h1>
        <Studio
          design={design}
          onChange={setDesign}
          url={`${profileUrl(handle)}?src=qr`}
          step={step}
          onStep={open}
          fade={fade}
          footer={
            <div className={clsx('fixed inset-x-0 bottom-0 z-30 border-t border-fg/15 bg-ground px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:border-0 lg:px-0 lg:pb-8 lg:pt-4', fade)}>
              <button type="button" onClick={go} className="btn-solid h-[52px] w-full text-base">
                {design.name.trim() ? 'Continue' : 'Add your name'} <ArrowRight size={18} />
              </button>
            </div>
          }
        />
      </main>
    </div>
  );
}
