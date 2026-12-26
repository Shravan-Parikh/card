'use client';

import { useRef, useState } from 'react';
import clsx from 'clsx';
import { Loader2, Upload } from 'lucide-react';
import type { CardDesign, Mark, Side } from '@/lib/card';
import { readLogo, traceLogo, type LogoPicture } from '@/lib/card/logo';
import { SYMBOLS, SYMBOL_GROUPS } from '@/lib/card/symbols';
import { Chips, Pills, Slider, Switch } from './bits';

export default function LogoPanel({ design, onChange }: { design: CardDesign; onChange: (d: Partial<CardDesign>, side?: Side) => void }) {
  const { mark } = design;
  const set = (p: Partial<Mark>) => onChange({ mark: { ...mark, ...p } }, 'front');
  const [group, setGroup] = useState(SYMBOLS[mark.symbol]?.group || SYMBOL_GROUPS[0]);
  const input = useRef<HTMLInputElement>(null);
  const [picture, setPicture] = useState<LogoPicture | null>(null);
  const [detail, setDetail] = useState(0);
  const [invert, setInvert] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const draw = (p: LogoPicture, d: number, inv: boolean) => {
    const path = traceLogo(p, d, inv);
    setError(path ? '' : 'We couldn’t find a clear shape there. Try moving Detail, or use a simpler version of the logo.');
    if (path) set({ kind: 'logo', path });
  };
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError('');
    try {
      const p = await readLogo(f);
      setPicture(p);
      setDetail(0);
      setInvert(false);
      draw(p, 0, false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We couldn’t open that file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <Pills
        label="Logo"
        value={mark.kind}
        options={[['logo', 'Your logo'], ['symbol', 'Emblem'], ['initials', 'Initials'], ['supremo', 'Supremo'], ['none', 'None']]}
        onChange={(kind) => set({ kind })}
      />
      {mark.kind === 'logo' && (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files[0]);
            }}
            className="flex min-h-[132px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-fg/25 px-5 py-6 text-center transition-colors hover:border-fg/60"
          >
            {busy ? (
              <Loader2 className="animate-spin" size={22} />
            ) : mark.path ? (
              <>
                <LogoShape path={mark.path} />
                <span className="text-sm text-dim">Change logo</span>
              </>
            ) : (
              <>
                <Upload size={22} />
                <span>
                  <span className="block text-[15px]">Upload your logo</span>
                  <span className="mt-1 block text-sm text-dim">PNG, JPG or SVG. It’s engraved in one colour, so simple shapes look best.</span>
                </span>
              </>
            )}
          </button>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          {picture && (
            <div className="space-y-4">
              <Slider label="Detail" min={-0.9} max={0.9} value={detail} onChange={(v) => { setDetail(v); draw(picture, v, invert); }} />
              <Switch label="Swap light and dark" on={invert} onChange={(v) => { setInvert(v); draw(picture, detail, v); }} />
            </div>
          )}
        </div>
      )}
      {mark.kind === 'symbol' && (
        <div>
          <Chips label="Kind of emblem" value={group} options={SYMBOL_GROUPS} onChange={setGroup} />
          <div role="radiogroup" aria-label="Emblem" className="mt-3 grid grid-cols-5 gap-2">
            {Object.entries(SYMBOLS)
              .filter(([, s]) => s.group === group)
              .map(([k, s]) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={mark.symbol === k}
                  aria-label={k.replace(/-\d$/, '').replace(/-/g, ' ')}
                  onClick={() => set({ symbol: k })}
                  className={clsx('grid aspect-square place-items-center rounded-xl border transition-colors', mark.symbol === k ? 'border-fg' : 'border-fg/15 text-dim hover:border-fg/40')}
                >
                  <svg viewBox="0 0 24 24" className="w-[46%]" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={s.d} />
                  </svg>
                </button>
              ))}
          </div>
        </div>
      )}
      {mark.kind !== 'none' && (mark.kind !== 'logo' || mark.path) && <Slider label="Size" min={0.5} max={1.8} value={mark.size} onChange={(size) => set({ size })} />}
    </div>
  );
}

function LogoShape({ path }: { path: string }) {
  // The path is 100 tall and starts at 0,0. Its width is the largest x in it.
  const w = Math.max(10, ...Array.from(path.matchAll(/[ML](-?[\d.]+) /g), (m) => Number(m[1])).slice(0, 20000));
  return (
    <svg viewBox={`0 0 ${w} 100`} className="h-16 max-w-full" fill="currentColor" fillRule="evenodd" aria-label="Your logo">
      <path d={path} />
    </svg>
  );
}
