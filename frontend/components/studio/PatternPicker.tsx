'use client';

import { useDeferredValue, useState } from 'react';
import clsx from 'clsx';
import { FlipHorizontal2, FlipVertical2 } from 'lucide-react';
import { ArtFace } from '@/components/CardFace';
import { NO_ART, type ArtChoice, type CardDesign } from '@/lib/card';
import { ART, ART_KEYS } from '@/lib/card/art';
import { Chips, Slider, Tile, ringed } from './bits';

const KINDS = { All: '', Lines: 'lines', Dots: 'dots', Shapes: 'shapes', Heritage: 'heritage', Nature: 'nature', Space: 'space', Tech: 'tech', Bold: 'bold', 'From your name': 'you', Frames: 'frames' } as const;
type Kind = keyof typeof KINDS;

export default function PatternPicker({ value, design, onChange }: { value: ArtChoice; design: CardDesign; onChange: (a: ArtChoice) => void }) {
  const [kind, setKind] = useState<Kind>('All');
  const art = ART[value.id];
  const name = useDeferredValue(design.name);
  const look = { name, finish: design.finish, ink: design.ink };
  const keys = ART_KEYS.filter((k) => kind === 'All' || ART[k].kind === KINDS[kind]);
  const flip = (bit: number) => onChange({ ...value, flip: value.flip ^ bit });

  return (
    <div className="space-y-6">
      {art && (
        <div className="space-y-5">
          <div role="radiogroup" aria-label={`${art.label} versions`} className="grid grid-cols-4 gap-3">
            {Array.from({ length: art.n }, (_, v) => (
              <Tile key={v} on={value.v === v} onClick={() => onChange({ ...value, v })} label={`${art.label} ${v + 1}`}>
                <ArtFace art={{ ...value, v }} {...look} px={220} className={ringed(value.v === v)} />
              </Tile>
            ))}
          </div>
          <div className="flex gap-2">
            {([[1, FlipHorizontal2, 'Flip sideways'], [2, FlipVertical2, 'Flip upside down']] as const).map(([bit, Icon, label]) => (
              <button key={bit} type="button" aria-pressed={Boolean(value.flip & bit)} aria-label={label} title={label} onClick={() => flip(bit)} className={clsx('btn w-12 border px-0', value.flip & bit ? 'border-fg' : 'border-fg/15 text-dim')}>
                <Icon size={18} />
              </button>
            ))}
            <button type="button" onClick={() => onChange(NO_ART)} className="btn px-4 text-dim hover:text-fg">
              Remove pattern
            </button>
          </div>
          <div className="grid grid-cols-2 gap-5">
            <Slider label="Size" min={0.6} max={2} value={value.zoom} onChange={(zoom) => onChange({ ...value, zoom })} />
            <Slider label="Line thickness" min={0.6} max={2.6} value={value.weight} onChange={(weight) => onChange({ ...value, weight })} />
          </div>
        </div>
      )}
      <div>
        <Chips label="Kind of pattern" value={kind} options={Object.keys(KINDS) as Kind[]} onChange={setKind} />
        <div role="radiogroup" aria-label="Pattern" className="mt-3 grid grid-cols-3 gap-x-3 gap-y-4">
          {keys.map((k) => (
            <Tile key={k} on={value.id === k} onClick={() => onChange({ ...value, id: k, v: 0 })} label={ART[k].label}>
              <ArtFace art={{ ...NO_ART, id: k }} {...look} px={260} className={ringed(value.id === k)} />
              <span className="mt-1.5 block truncate text-sm text-dim">{ART[k].label}</span>
            </Tile>
          ))}
        </div>
      </div>
    </div>
  );
}
