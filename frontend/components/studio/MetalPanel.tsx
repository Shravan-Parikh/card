'use client';

import clsx from 'clsx';
import { FINISHES, INKS, inkOf, type CardDesign, type Finish } from '@/lib/card';
import { Group, Tile, ringed } from './bits';

export default function MetalPanel({ design, onChange }: { design: CardDesign; onChange: (d: Partial<CardDesign>) => void }) {
  const inks = FINISHES[design.finish].inks;
  const ink = inkOf(design);
  return (
    <div className="space-y-10">
      <Group title="Metal" note="Screens show these colours closely, not exactly.">
        <div role="radiogroup" aria-label="Metal" className="grid grid-cols-4 gap-3">
          {(Object.keys(FINISHES) as Finish[]).map((f) => (
            <Tile key={f} on={design.finish === f} onClick={() => onChange({ finish: f })} label={FINISHES[f].label}>
              <span className={clsx('block aspect-[85.6/54] rounded-lg', ringed(design.finish === f))} style={{ background: FINISHES[f].sheen }} />
              <span className="mt-1.5 block text-sm text-dim">{FINISHES[f].label}</span>
            </Tile>
          ))}
        </div>
      </Group>
      {inks.length > 1 && (
        <Group title="Print colour">
          <div role="radiogroup" aria-label="Print colour" className="flex gap-2">
            {inks.map((i) => (
              <button key={i} type="button" role="radio" aria-checked={ink === i} onClick={() => onChange({ ink: i })} className={clsx('btn border px-4', ink === i ? 'border-fg' : 'border-fg/15 text-dim')}>
                <span className="h-5 w-5 rounded-full ring-1 ring-fg/20" style={{ background: INKS[i].color }} /> {INKS[i].label}
              </button>
            ))}
          </div>
        </Group>
      )}
    </div>
  );
}
