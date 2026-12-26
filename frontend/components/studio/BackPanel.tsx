'use client';

import { useState } from 'react';
import { QrThumb } from '@/components/CardFace';
import { FINISHES, NOTE_MAX, NO_ART, needsPanel, type CardBack, type CardDesign, type QrStyle, type Side } from '@/lib/card';
import { Group, Pills, Switch, Tile, ringed } from './bits';
import PatternPicker from './PatternPicker';

const STYLES: [QrStyle, string][] = [['square', 'Classic'], ['soft', 'Soft'], ['dots', 'Dots'], ['bars', 'Bars']];

export default function BackPanel({ design, url, onChange }: { design: CardDesign; url: string; onChange: (d: Partial<CardDesign>, side?: Side) => void }) {
  const { back } = design;
  const set = (p: Partial<CardBack>) => onChange({ back: { ...back, ...p } }, 'back');
  const same = back.art.id === design.art.id && back.art.v === design.art.v;
  const [own, setOwn] = useState(Boolean(back.art.id) && !same);
  const pattern = own ? 'own' : back.art.id ? 'same' : 'none';

  return (
    <div className="space-y-10">
      <div className="space-y-6">
        <Switch label="QR code" hint="For phones that can’t read a tap. It opens the same page." on={back.qr} onChange={(qr) => set({ qr })} />
        {back.qr && (
          <>
            <div role="radiogroup" aria-label="QR style" className="grid grid-cols-4 gap-3">
              {STYLES.map(([k, label]) => (
                <Tile key={k} on={back.style === k} onClick={() => set({ style: k })} label={label}>
                  <QrThumb style={k} url={url} className={ringed(back.style === k)} />
                  <span className="mt-1.5 block text-center text-sm text-dim">{label}</span>
                </Tile>
              ))}
            </div>
            <div>
              <p className="label">Where</p>
              <Pills label="QR position" value={back.at} options={[['left', 'Left'], ['center', 'Middle'], ['right', 'Right']]} onChange={(at) => set({ at })} />
            </div>
            <div>
              <p className="label">Size</p>
              <Pills label="QR size" value={back.size} options={[['S', 'Small'], ['M', 'Medium'], ['L', 'Large']]} onChange={(size) => set({ size })} />
            </div>
            <label className="block">
              <span className="label">Words under the code</span>
              <input className="input" maxLength={NOTE_MAX} placeholder="Scan to connect" value={back.note} onChange={(e) => set({ note: e.target.value })} />
            </label>
            {design.mark.kind !== 'none' && <Switch label="Logo in the middle of the code" on={back.mark} onChange={(mark) => set({ mark })} />}
            {FINISHES[design.finish].dark && !needsPanel(design) && (
              <Switch label="Solid panel behind the code" hint={back.solid ? 'Every phone can read it.' : 'Without it, some older phones can’t read the code.'} on={back.solid} onChange={(solid) => set({ solid })} />
            )}
          </>
        )}
      </div>
      <Group title="Pattern on the back">
        <Pills
          label="Pattern on the back"
          value={pattern}
          options={design.art.id ? [['same', 'Same as the front'], ['own', 'A different one'], ['none', 'Plain metal']] : [['own', 'Choose one'], ['none', 'Plain metal']]}
          onChange={(v) => {
            setOwn(v === 'own');
            if (v === 'none') set({ art: NO_ART });
            if (v === 'same') set({ art: { ...design.art, flip: design.art.flip ^ 1 } });
          }}
        />
        {pattern === 'own' && (
          <div className="mt-6">
            <PatternPicker value={back.art} design={design} onChange={(art) => set({ art })} />
          </div>
        )}
      </Group>
    </div>
  );
}
