'use client';

import clsx from 'clsx';
import { FINISHES, inkOf, type CardDesign, type Finish, type Side } from '@/lib/card';

/** Swatches of every metal, for places with no room for names. */
export function FinishPicker({ design, onChange }: { design: CardDesign; onChange: (d: CardDesign) => void }) {
  return (
    <div role="radiogroup" aria-label="Metal" className="-mx-1.5 flex flex-wrap">
      {(Object.keys(FINISHES) as Finish[]).map((f) => (
        <button
          key={f}
          type="button"
          role="radio"
          aria-checked={design.finish === f}
          aria-label={FINISHES[f].label}
          title={FINISHES[f].label}
          onClick={() => onChange({ ...design, finish: f, ink: inkOf({ finish: f, ink: design.ink }) })}
          className="grid h-11 w-10 place-items-center"
        >
          <span
            className={clsx('h-7 w-7 rounded-full ring-offset-2 ring-offset-ground transition-shadow', design.finish === f ? 'ring-2 ring-fg' : 'ring-1 ring-fg/25')}
            style={{ background: FINISHES[f].sheen }}
          />
        </button>
      ))}
    </div>
  );
}

export function SideSwitch({ side, onChange }: { side: Side; onChange: (s: Side) => void }) {
  return (
    <div role="radiogroup" aria-label="Side" className="inline-flex rounded-full bg-fg/[0.07] p-1">
      {(['front', 'back'] as Side[]).map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={side === s}
          onClick={() => onChange(s)}
          className={clsx('min-h-[36px] rounded-full px-4 text-sm capitalize transition-colors', side === s ? 'bg-fg text-ground' : 'text-dim hover:text-fg')}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
