'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Shuffle } from 'lucide-react';
import CardFace, { scrollerOf } from '@/components/CardFace';
import { FINISHES, type CardDesign, type Finish } from '@/lib/card';
import { DESIGNS, GROUPS, wear, type Design } from '@/lib/card/designs';
import { hash } from '@/lib/card/geometry';
import { Chips, Tile, ringed } from './bits';

/** Every design in one mixed order, so the first screen shows the range. */
export const MIXED = [...DESIGNS].sort((a, b) => hash(`${a.id}~`) - hash(`${b.id}~`));
const TABS = ['All', ...GROUPS] as const;
const PAGE = 24;

/** Any design, on any metal it can be printed on. */
export function surprise(card: CardDesign): CardDesign {
  const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const next = wear(card, any(DESIGNS.filter((d) => d.id !== card.design)));
  if (Math.random() < 0.5) return next;
  const finish = any(Object.keys(FINISHES) as Finish[]);
  return { ...next, finish, ink: any(FINISHES[finish].inks) };
}

export default function DesignPicker({ design, onChange }: { design: CardDesign; onChange: (d: CardDesign) => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('All');
  const [count, setCount] = useState(PAGE);
  const end = useRef<HTMLDivElement>(null);
  const list = useMemo(() => (tab === 'All' ? MIXED : DESIGNS.filter((d) => d.group === tab)), [tab]);
  // Only the customer's own words and logo matter to the thumbnails. Typing stays quick while they catch up.
  const { name, line, company, mark, detailsOn, details } = design;
  const mine = useMemo(() => ({ ...design, name, line, company, mark, detailsOn, details }), [name, line, company, mark, detailsOn, details.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const base = useDeferredValue(mine);

  useEffect(() => {
    if (!end.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setCount((n) => n + PAGE), { root: scrollerOf(end.current), rootMargin: '900px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [list, count]);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-medium tracking-[-0.03em]">{DESIGNS.length} designs</h2>
        <button type="button" onClick={() => onChange(surprise(design))} className="btn-line px-4">
          <Shuffle size={16} /> Surprise me
        </button>
      </div>
      <Chips
        label="Kind of design"
        value={tab}
        options={TABS}
        onChange={(t) => {
          setTab(t);
          setCount(PAGE);
        }}
      />
      <div role="radiogroup" aria-label="Design" className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-2">
        {list.slice(0, count).map((d) => (
          <DesignTile key={d.id} d={d} base={base} on={design.design === d.id} onPick={() => onChange(wear(design, d))} />
        ))}
      </div>
      {count < list.length && <div ref={end} className="h-10" />}
    </div>
  );
}

export function DesignTile({ d, base, on, onPick }: { d: Design; base: CardDesign; on: boolean; onPick: () => void }) {
  const worn = useMemo(() => wear(base, d), [base, d]);
  return (
    <Tile on={on} onClick={onPick} label={d.name}>
      <CardFace design={worn} className={ringed(on)} />
      <span className={clsx('mt-2 block truncate text-sm', on ? 'text-fg' : 'text-dim')}>{d.name}</span>
    </Tile>
  );
}
