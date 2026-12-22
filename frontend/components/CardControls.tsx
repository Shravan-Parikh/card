'use client';

import clsx from 'clsx';
import { FINISHES, LINE_MAX, NAME_MAX, type CardDesign, type Finish, type Lettering, type Side } from '@/lib/card';

export function FinishPicker({ value, onChange }: { value: Finish; onChange: (f: Finish) => void }) {
  return (
    <div role="radiogroup" aria-label="Finish" className="flex gap-1">
      {(Object.keys(FINISHES) as Finish[]).map((f) => (
        <button
          key={f}
          type="button"
          role="radio"
          aria-checked={value === f}
          onClick={() => onChange(f)}
          className="flex min-h-[44px] items-center gap-2.5 rounded-full px-2 text-[15px]"
        >
          <span
            className={clsx(
              'h-7 w-7 rounded-full ring-offset-2 ring-offset-ground transition-shadow',
              value === f ? 'ring-2 ring-fg' : 'ring-1 ring-fg/25',
            )}
            style={{ background: FINISHES[f].swatch }}
          />
          <span className={value === f ? 'text-fg' : 'text-dim'}>{FINISHES[f].label}</span>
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
          className={clsx(
            'min-h-[36px] rounded-full px-4 text-sm capitalize transition-colors',
            side === s ? 'bg-fg text-ground' : 'text-dim hover:text-fg',
          )}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

export function QrSwitch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="QR code on the back" onClick={() => onChange(!on)} className="flex min-h-[44px] w-full items-center justify-between text-left">
      <span>
        <span className="block text-[15px]">QR code on the back</span>
        <span className="block text-sm text-dim">For phones that can’t read a tap</span>
      </span>
      <span className={clsx('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-fg' : 'bg-fg/20')}>
        <span className={clsx('absolute left-1 top-1 h-5 w-5 rounded-full bg-ground transition-transform', on && 'translate-x-5')} />
      </span>
    </button>
  );
}

/** Everything a customer can choose about the physical card. */
export default function CardControls({
  design,
  onChange,
  onSide,
}: {
  design: CardDesign;
  onChange: (d: CardDesign) => void;
  /** Turn the preview to the side being edited. */
  onSide: (s: Side) => void;
}) {
  const set = (patch: Partial<CardDesign>, side: Side) => {
    onChange({ ...design, ...patch });
    onSide(side);
  };
  return (
    <div className="space-y-7">
      <label className="block">
        <span className="label">Name</span>
        <input className="input" autoComplete="name" maxLength={NAME_MAX} placeholder="Your name" value={design.name} onChange={(e) => set({ name: e.target.value }, 'front')} />
      </label>
      <label className="block">
        <span className="label">Second line, optional</span>
        <input className="input" maxLength={LINE_MAX} placeholder="What you do" value={design.line} onChange={(e) => set({ line: e.target.value }, 'front')} />
      </label>
      <div>
        <p className="label">Lettering</p>
        <div role="radiogroup" aria-label="Lettering" className="grid grid-cols-2 gap-2">
          {(['plain', 'dot'] as Lettering[]).map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={design.lettering === l}
              onClick={() => set({ lettering: l }, 'front')}
              className={clsx(
                'h-14 truncate rounded-xl border px-3 transition-colors',
                l === 'dot' ? 'font-dot text-xl font-black' : 'text-lg font-medium',
                design.lettering === l ? 'border-fg' : 'border-fg/15 text-dim hover:border-fg/40',
              )}
            >
              {l === 'dot' ? 'Dotted' : 'Plain'}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">Finish</p>
        <FinishPicker value={design.finish} onChange={(finish) => onChange({ ...design, finish })} />
      </div>
      <QrSwitch on={design.qr} onChange={(qr) => set({ qr }, 'back')} />
    </div>
  );
}
