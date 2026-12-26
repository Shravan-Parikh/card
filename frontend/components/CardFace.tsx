'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { FINISHES, INKS, inkOf, type ArtChoice, type CardDesign, type Finish, type Ink, type QrStyle, type Side } from '@/lib/card';
import { drawArt } from '@/lib/card/art';
import { composeFace } from '@/lib/card/compose';
import { H, W, type Prim } from '@/lib/card/geometry';
import { faceReady, loadFaces, setText, type FaceKey } from '@/lib/card/lettering';
import { qrPrims } from '@/lib/card/qr';
import { paint } from '@/lib/card/render';

// Hundreds of cards can be waiting to be drawn at once. Take a few each frame so scrolling stays smooth.
const waiting = new Set<() => void>();
let running = false;
function whenFree(job: () => void) {
  waiting.add(job);
  if (running) return;
  running = true;
  const tick = () => {
    const began = performance.now();
    for (const j of Array.from(waiting)) {
      waiting.delete(j);
      j();
      if (performance.now() - began > 9) break;
    }
    if (waiting.size) requestAnimationFrame(tick);
    else running = false;
  };
  requestAnimationFrame(tick);
}

/** The box this element scrolls in, or null for the page. Lets things be made ready before they scroll in. */
export function scrollerOf(el: Element) {
  const panel = el.closest('[role=tabpanel]');
  return panel && getComputedStyle(panel).overflowY === 'auto' ? panel : null;
}

/** A flat drawing that exists only while it's on screen or about to be. */
function Drawing({ look, face, prims, finish, ink, px, w = W, h = H, className, style }: {
  /** Changes whenever the drawing should be redone. */
  look: string;
  face?: FaceKey;
  prims: () => Prim[];
  finish?: Finish;
  ink?: string;
  px: number;
  w?: number;
  h?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const latest = useRef(prims);
  latest.current = prims;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: scrollerOf(ref.current!), rootMargin: '500px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const c = ref.current!;
    if (!near) {
      c.width = c.height = 1; // hand the memory back
      return;
    }
    let gone = false;
    const job = () => {
      if (gone) return;
      c.width = px;
      c.height = Math.round((px * h) / w);
      const ctx = c.getContext('2d')!;
      const color = ink || getComputedStyle(c).color;
      paint(ctx, latest.current(), color, undefined, px / w);
    };
    const go = () => !gone && whenFree(job);
    if (!face || faceReady(face)) go();
    else loadFaces(face).then(go, go);
    return () => {
      gone = true;
      waiting.delete(job);
    };
  }, [near, look, face, ink, px, w, h]);

  return <canvas ref={ref} width={1} height={1} aria-hidden className={clsx('block w-full', className)} style={{ aspectRatio: `${w} / ${h}`, background: finish && FINISHES[finish].sheen, ...style }} />;
}

const CARD_SHAPE = 'rounded-[3.7%/5.9%]';

/** One side of a card, drawn flat. */
export default function CardFace({ design, side = 'front', url = 'https://supremo.card/you?src=qr', px = 420, className }: { design: CardDesign; side?: Side; url?: string; px?: number; className?: string }) {
  return (
    <Drawing
      look={side + url + JSON.stringify(side === 'front' ? { ...design, back: 0 } : design)}
      face={design.face}
      prims={() => composeFace(design, side, url)}
      finish={design.finish}
      ink={INKS[inkOf(design)].color}
      px={px}
      className={clsx(CARD_SHAPE, className)}
    />
  );
}

/** Artwork on its own, for the pattern picker. */
export function ArtFace({ art, name, finish, ink, px = 300, className }: { art: ArtChoice; name: string; finish: Finish; ink: Ink; px?: number; className?: string }) {
  return <Drawing look={JSON.stringify(art) + name} prims={() => drawArt(art, name)} finish={finish} ink={INKS[inkOf({ finish, ink })].color} px={px} className={clsx(CARD_SHAPE, className)} />;
}

/** A word set in one of the card's faces, in the text colour around it. */
export function Lettering({ text, face, look = '', className }: { text: string; face: FaceKey; look?: string; className?: string }) {
  return (
    <Drawing
      look={text + face + look}
      face={face}
      prims={() => {
        const t = setText(text, { cap: 9, face, max: 72 });
        return t.draw((80 - t.w) / 2, 11 + t.cap / 2);
      }}
      px={320}
      w={80}
      h={22}
      className={className}
    />
  );
}

/** The QR code in one of its styles, dark on light as it's meant to be read. */
export function QrThumb({ style, url, className }: { style: QrStyle; url: string; className?: string }) {
  return <Drawing look={style + url} prims={() => qrPrims(url, 8, 8, 84, style, false).prims} ink="#141416" px={220} w={100} h={100} className={clsx('rounded-xl', className)} style={{ background: '#f1f2f4' }} />;
}
