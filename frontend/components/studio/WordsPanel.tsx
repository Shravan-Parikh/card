'use client';

import { useDeferredValue, useEffect, useState } from 'react';
import clsx from 'clsx';
import CardFace, { Lettering } from '@/components/CardFace';
import { DETAIL_MAX, LINE_MAX, NAME_MAX, NO_ART, type CardDesign, type LayoutKey, type Side } from '@/lib/card';
import { movedToBack } from '@/lib/card/compose';
import { LAYOUTS, LAYOUT_KEYS } from '@/lib/card/layouts';
import { FACES, FACE_KEYS, loadFaces, missingLetters } from '@/lib/card/lettering';
import { Group, Pills, Slider, Tile, ringed } from './bits';

const HINTS = ['+91 98765 43210', 'you@example.com', 'example.com'];

export default function WordsPanel({ design, onChange }: { design: CardDesign; onChange: (d: Partial<CardDesign>, side?: Side) => void }) {
  const d = useDeferredValue(design);
  const [note, setNote] = useState('');
  useEffect(() => {
    let gone = false;
    loadFaces(d.face)
      .catch(() => {})
      .then(() => {
        if (gone) return;
        const lost = missingLetters([d.name, d.line, d.company, ...d.details].join(''), d.face);
        const moved = movedToBack(d);
        setNote(
          lost.length
            ? `We can’t engrave ${lost.slice(0, 6).join(' ')} yet, so it’s left off. English letters all work.`
            : moved.length
              ? `This layout has no room for “${moved[0]}”${moved.length > 1 ? ' and the rest' : ''}, so it’s on the back.`
              : '',
        );
      });
    return () => {
      gone = true;
    };
  }, [d]);

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <label className="block">
          <span className="label">Name</span>
          <input className="input" autoComplete="name" maxLength={NAME_MAX} placeholder="Your name" value={design.name} onChange={(e) => onChange({ name: e.target.value }, 'front')} />
        </label>
        <label className="block">
          <span className="label">Tagline</span>
          <input className="input" maxLength={LINE_MAX} placeholder="What you do" value={design.line} onChange={(e) => onChange({ line: e.target.value }, 'front')} />
        </label>
        <label className="block">
          <span className="label">Company</span>
          <input className="input" autoComplete="organization" maxLength={LINE_MAX} placeholder="Where you do it" value={design.company} onChange={(e) => onChange({ company: e.target.value }, 'front')} />
        </label>
        {note && <p className="text-sm text-dim">{note}</p>}
      </div>

      <Group title="Contact details" note="Printed details can’t change later. Your page always can.">
        <div className="space-y-2">
          {HINTS.map((hint, i) => (
            <input
              key={hint}
              className="input"
              aria-label={`Contact detail ${i + 1}`}
              maxLength={DETAIL_MAX}
              placeholder={hint}
              value={design.details[i] || ''}
              onChange={(e) => onChange({ details: [0, 1, 2].map((k) => (k === i ? e.target.value : design.details[k] || '')) }, design.detailsOn)}
            />
          ))}
        </div>
        <div className="mt-3">
          <Pills label="Where contact details go" value={design.detailsOn} options={[['back', 'On the back'], ['front', 'On the front']]} onChange={(v) => onChange({ detailsOn: v }, v)} />
        </div>
      </Group>

      <Group title="Layout">
        <div role="radiogroup" aria-label="Layout" className="grid grid-cols-3 gap-x-3 gap-y-4">
          {LAYOUT_KEYS.map((k: LayoutKey) => (
            <Tile key={k} on={design.layout === k} onClick={() => onChange({ layout: k }, 'front')} label={LAYOUTS[k][0]}>
              <CardFace design={{ ...d, layout: k, art: NO_ART }} px={300} className={ringed(design.layout === k)} />
              <span className="mt-1.5 block truncate text-sm text-dim">{LAYOUTS[k][0]}</span>
            </Tile>
          ))}
        </div>
      </Group>

      <Group title="Lettering">
        <Slider label="Size" min={0.7} max={1.4} value={design.size} onChange={(size) => onChange({ size }, 'front')} />
        <div role="radiogroup" aria-label="Lettering" className="mt-4 grid grid-cols-2 gap-2">
          {FACE_KEYS.map((k) => (
            <Tile key={k} on={design.face === k} onClick={() => onChange({ face: k }, 'front')} label={FACES[k].label} className={clsx('rounded-xl border px-3 pb-2 pt-3 transition-colors', design.face === k ? 'border-fg' : 'border-fg/15 hover:border-fg/40')}>
              <Lettering text={d.name.trim() || 'Your name'} face={k} />
              <span className="mt-1 block text-center text-sm text-dim">{FACES[k].label}</span>
            </Tile>
          ))}
        </div>
      </Group>
    </div>
  );
}
