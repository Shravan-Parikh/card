'use client';

import type { ReactNode } from 'react';
import clsx from 'clsx';

/** A thing to pick, shown as itself. */
export function Tile({ on, onClick, label, children, className }: { on: boolean; onClick: () => void; label: string; children: ReactNode; className?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-label={label} onClick={onClick} className={clsx('group min-w-0 text-left', className)}>
      {children}
    </button>
  );
}
/** The outline a chosen card wears. */
export const ringed = (on: boolean) =>
  clsx('ring-offset-2 ring-offset-ground transition-shadow', on ? 'ring-2 ring-fg' : 'ring-0 group-hover:ring-1 group-hover:ring-fg/40');

export function Pills<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={clsx('min-h-[44px] rounded-full border px-4 text-[15px] transition-colors', value === v ? 'border-fg bg-fg text-ground' : 'border-fg/15 text-dim hover:border-fg/40 hover:text-fg')}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** Categories, on one line that scrolls sideways. */
export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:-mx-1 sm:px-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={(e) => {
            onChange(o);
            const row = e.currentTarget.parentElement!;
            row.scrollTo({ left: e.currentTarget.offsetLeft - row.clientWidth / 3, behavior: 'smooth' });
          }}
          className={clsx('min-h-[44px] shrink-0 rounded-full px-3.5 text-[15px] transition-colors', value === o ? 'bg-fg/10 text-fg' : 'text-dim hover:text-fg')}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step = 0.05, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="range" className="slider" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="flex min-h-[44px] w-full items-center justify-between gap-5 text-left">
      <span>
        <span className="block text-[15px]">{label}</span>
        {hint && <span className="block text-sm text-dim">{hint}</span>}
      </span>
      <span className={clsx('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-fg' : 'bg-fg/20')}>
        <span className={clsx('absolute left-1 top-1 h-5 w-5 rounded-full bg-ground transition-transform', on && 'translate-x-5')} />
      </span>
    </button>
  );
}

export function Group({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-lg font-medium tracking-[-0.02em]">{title}</h3>
      {children}
      {note && <p className="mt-3 text-sm text-dim">{note}</p>}
    </section>
  );
}
