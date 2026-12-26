'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { Undo2 } from 'lucide-react';
import { SideSwitch } from '@/components/CardControls';
import MetalCard from '@/components/MetalCard';
import { inkOf, type CardDesign, type Side } from '@/lib/card';
import { toneFor } from '@/lib/useCard';
import BackPanel from './BackPanel';
import DesignPicker from './DesignPicker';
import LogoPanel from './LogoPanel';
import MetalPanel from './MetalPanel';
import PatternPicker from './PatternPicker';
import WordsPanel from './WordsPanel';

export const STEPS = ['designs', 'words', 'pattern', 'logo', 'back', 'metal'] as const;
export type Step = (typeof STEPS)[number];
const LABEL: Record<Step, string> = { designs: 'Designs', words: 'Words', pattern: 'Pattern', logo: 'Logo', back: 'Back', metal: 'Metal' };

/** Step back through changes. A burst of typing or dragging counts as one. */
function useUndo(design: CardDesign, onChange: (d: CardDesign) => void) {
  const past = useRef<CardDesign[]>([]);
  const last = useRef(0);
  const [any, setAny] = useState(false);
  const change = useCallback(
    (d: CardDesign) => {
      const now = Date.now();
      if (now - last.current > 700) past.current = [...past.current.slice(-49), design];
      last.current = now;
      setAny(true);
      onChange(d);
    },
    [design, onChange],
  );
  const undo = () => {
    const d = past.current.pop();
    setAny(past.current.length > 0);
    last.current = 0;
    if (d) onChange(d);
  };
  return [change, any ? undo : null] as const;
}

/**
 * The card designer: the card on one side, everything you can change about it on
 * the other. On a phone the card stays pinned to the top while you scroll.
 */
export default function Studio({
  design,
  onChange,
  url,
  step,
  onStep,
  footer,
  fade = '',
  embedded = false,
}: {
  design: CardDesign;
  onChange: (d: CardDesign) => void;
  url: string;
  step: Step;
  onStep: (s: Step) => void;
  /** Sits under the controls. */
  footer?: ReactNode;
  fade?: string;
  /** Inside the dashboard, which has its own header and save bar. */
  embedded?: boolean;
}) {
  const [side, setSide] = useState<Side>('front');
  const [change, undo] = useUndo(design, onChange);
  const panel = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const patch = useCallback(
    (p: Partial<CardDesign>, to?: Side) => {
      const next = { ...design, ...p };
      change({ ...next, ink: inkOf(next) });
      if (to) setSide(to);
    },
    [design, change],
  );

  const open = (s: Step) => {
    onStep(s);
    setSide(s === 'back' ? 'back' : 'front');
  };
  // A step can also change from outside: a link to it, or the button below.
  useEffect(() => setSide(step === 'back' ? 'back' : 'front'), [step]);
  // Each step starts at its top.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    panel.current?.scrollTo(0, 0);
    if (window.innerWidth < 1024 && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  }, [step]);

  const tabs = (
    <div role="tablist" aria-label="Design your card" className="no-scrollbar flex gap-1 overflow-x-auto">
      {STEPS.map((s) => (
        <button
          key={s}
          type="button"
          role="tab"
          aria-selected={step === s}
          onClick={(e) => {
            open(s);
            const row = e.currentTarget.parentElement!;
            row.scrollTo({ left: e.currentTarget.offsetLeft - row.clientWidth / 3, behavior: 'smooth' });
          }}
          className={clsx('min-h-[44px] shrink-0 rounded-full px-3.5 text-[15px] lg:px-3 transition-colors', step === s ? 'bg-fg text-ground' : 'text-dim hover:text-fg')}
        >
          {LABEL[s]}
        </button>
      ))}
    </div>
  );

  return (
    <div ref={top} className={clsx('lg:grid lg:gap-10', embedded ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,416px)]' : 'min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_440px]')}>
      <div
        data-tone={embedded ? toneFor(design) : undefined}
        className={clsx(
          'sticky z-20 flex flex-col',
          fade,
          embedded
            ? 'top-[116px] -mx-4 h-[42svh] rounded-none transition-colors duration-700 sm:mx-0 sm:rounded-3xl lg:top-24 lg:h-[calc(100svh-8rem)]'
            : 'top-0 -mx-5 h-[42svh] bg-ground sm:-mx-10 lg:mx-0 lg:h-[calc(100svh-5rem)] lg:bg-transparent',
        )}
      >
        <MetalCard design={design} url={url} side={side} onSide={setSide} pose="flat" className="min-h-0 flex-1" />
        <div className="flex items-center justify-center gap-2 pb-2 lg:pb-8">
          <span className="w-11" />
          <SideSwitch side={side} onChange={setSide} />
          <button type="button" onClick={undo || undefined} disabled={!undo} aria-label="Undo" title="Undo" className="grid h-11 w-11 place-items-center rounded-full text-dim transition-opacity hover:text-fg disabled:opacity-0">
            <Undo2 size={18} />
          </button>
        </div>
        <div className={clsx('pb-2 lg:hidden', embedded ? 'px-4' : 'px-5 sm:px-10')}>{tabs}</div>
      </div>

      <div className={clsx('flex min-h-0 flex-col', !embedded && 'lg:h-[calc(100svh-5rem)]')}>
        <div className="hidden pb-4 lg:block">{tabs}</div>
        <div ref={panel} role="tabpanel" aria-label={LABEL[step]} className={clsx('min-h-0 flex-1 pt-5 lg:pt-2', !embedded && 'pb-10 lg:-mx-2 lg:overflow-y-auto lg:px-2')}>
          {step === 'designs' && <DesignPicker design={design} onChange={(d) => { change(d); setSide('front'); }} />}
          {step === 'words' && <WordsPanel design={design} onChange={patch} />}
          {step === 'pattern' && (
            <>
              <h2 className="mb-4 text-2xl font-medium tracking-[-0.03em]">Pattern</h2>
              <PatternPicker
                value={design.art}
                design={design}
                onChange={(art) => {
                  // The back follows along until it's given a pattern of its own.
                  const linked = design.back.art.id === design.art.id && design.back.art.v === design.art.v;
                  patch({ art, back: linked ? { ...design.back, art: { ...art, flip: art.flip ^ 1 } } : design.back }, 'front');
                }}
              />
            </>
          )}
          {step === 'logo' && <LogoPanel design={design} onChange={patch} />}
          {step === 'back' && <BackPanel design={design} url={url} onChange={patch} />}
          {step === 'metal' && <MetalPanel design={design} onChange={patch} />}
        </div>
        {footer}
      </div>
    </div>
  );
}
