'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Studio, { type Step } from '@/components/studio/Studio';
import { profileUrl } from '@/lib/api';
import type { CardDesign } from '@/lib/card';

/** The physical card, designed against the owner's real link. Saved with the rest of the page. */
export default function CardTab({ slug, design, onChange, onOrder, admin }: {
  slug: string;
  design: CardDesign;
  onChange: (d: CardDesign) => void;
  onOrder: (d: CardDesign) => void;
  admin?: boolean;
}) {
  const [step, setStep] = useState<Step>('designs');
  return (
    <>
      <div className="-mt-2 mb-6 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!design.name.trim()} onClick={() => onOrder(design)} className="btn-solid px-5">
          Order this card <ArrowRight size={17} />
        </button>
        <Link href="/orders" className="btn px-4 text-dim hover:text-fg">
          Your orders
        </Link>
        {admin && (
          <Link href="/admin" className="btn px-4 text-dim hover:text-fg">
            All orders
          </Link>
        )}
      </div>
      <Studio design={design} onChange={onChange} url={`${profileUrl(slug)}?src=qr`} step={step} onStep={setStep} embedded />
    </>
  );
}
