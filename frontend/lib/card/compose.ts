/** compose.ts — puts a whole face together: artwork, then words, logo and QR on top. */
import { CARD_MM, solidCode, type CardDesign, type Side } from './index';
import { drawArt } from './art';
import { H, W, bounds, clear, grow, mapPrim, overlaps, parsePath, poly, roundRect, type Box, type Prim } from './geometry';
import { Page, layoutOf, markPrims } from './layouts';
import { faceOf, setText } from './lettering';
import { qrPrims } from './qr';
import { WORD_BOX, WORD_LETTERS, WORD_STROKE } from '../brand';

const M = 6.4;
const QR_MM = { S: 22, M: 27, L: 32 };

const rowsOf = (d: CardDesign) => d.details.map((s) => s.trim()).filter(Boolean);
/** Small lines of text in a corner. */
function rows(d: CardDesign, list: string[], x: number, y: number, h: 'l' | 'r', v: 't' | 'b', max: number): Prim[] {
  const cap = 1.55;
  const step = 3.5;
  const y0 = v === 't' ? y + cap : y - (list.length - 1) * step;
  return list.flatMap((s, i) => {
    const t = setText(s, { cap, face: faceOf(d.face).pair, max });
    return t.draw(h === 'l' ? x : x - t.w, y0 + i * step);
  });
}

/** The front, plus any words that had no room on it. Those go on the back, so nothing typed is lost. */
function front(d: CardDesign): { prims: Prim[]; left: string[] } {
  const p = new Page(d);
  layoutOf(d.layout)[1](p);
  p.finish();
  const list = d.detailsOn === 'front' ? rowsOf(d) : [];
  if (list.length) {
    const spot = ([['r', 'b'], ['r', 't'], ['l', 't'], ['l', 'b']] as const)
      .map(([h, v]) => rows(d, list, h === 'l' ? M : W - M, v === 't' ? M : H - M, h, v, 40))
      .find((t) => !p.keep.some((k) => overlaps(k, grow(bounds(t), 1))));
    spot ? p.add(spot) : p.left.add('details');
  }
  const left = [p.left.has('line') ? d.line : '', p.left.has('company') ? d.company : ''].filter((s) => s.trim());
  return { prims: [...clear(drawArt(d.art, d.name), p.keep), ...p.words], left: p.left.has('details') ? [...left, ...list] : left };
}

function wordmark(x: number, y: number, w: number): Prim[] {
  const s = w / WORD_BOX.w;
  return WORD_LETTERS.map((l) => mapPrim({ k: 'shape', c: parsePath(l.d), w: WORD_STROKE }, (a, b) => [x + (a + l.x - WORD_BOX.x) * s, y + (b - WORD_BOX.y) * s], s));
}

function back(d: CardDesign, url: string): Prim[] {
  const b = d.back;
  const keep: Box[] = [];
  const out: Prim[] = [];
  const place = (p: Prim[], pad = 2.4) => {
    if (!p.length) return;
    out.push(...p);
    keep.push(grow(bounds(p), pad));
  };

  const list = [...front(d).left, ...(d.detailsOn === 'back' ? rowsOf(d) : [])];
  const at = b.qr ? b.at : 'none';
  const mark = 17;
  if (b.qr) {
    const pair = faceOf(d.face).pair;
    const middle = at === 'center';
    // In the middle everything shares one column, so the code gives way to the words under it.
    const foot = (b.note.trim() ? 4.2 : 0) + (middle && list.length ? 4.6 : 0) + (middle ? 6.4 : 0);
    const size = Math.min(QR_MM[b.size], H - 10 - foot);
    const x = at === 'left' ? M : at === 'right' ? W - M - size : (W - size) / 2;
    const y = (H - size - foot) / 2;
    const plate = solidCode(d);
    const quiet = plate ? size * 0.075 : 0;
    const { prims, hole } = qrPrims(url, x + quiet, y + quiet, size - quiet * 2, b.style, b.mark);
    if (b.mark) {
      const m = markPrims(d, hole * 0.72, new Page(d).initials);
      if (m) {
        const k = Math.min(1, (hole * 0.78) / m.w);
        prims.push(...m.prims.map((q) => mapPrim(q, (a, c) => [x + size / 2 + (a - m.w / 2) * k, y + size / 2 + (c - m.h / 2) * k], k)));
      }
    }
    if (plate) out.push(poly(roundRect(x, y, size, size, b.style === 'square' ? 1.2 : 2.6)), ...prims.map(bare));
    else out.push(...prims);
    keep.push(grow({ x, y, w: size, h: size }, plate ? 2 : 3));
    let under = y + size;
    if (b.note.trim()) {
      const note = setText(b.note, { cap: 1.35, face: pair, caps: true, track: 0.35, max: middle ? 60 : size });
      under += 4.2;
      place(note.draw(x + (size - note.w) / 2, under), 1.8);
    }
    if (middle && list.length) {
      const t = setText(list.join('   ·   '), { cap: 1.45, face: pair, max: W - M * 2 });
      under += 4.6;
      place(t.draw((W - t.w) / 2, under), 1.8);
    }
    if (middle) place(wordmark((W - mark) / 2, under + 3.1, mark));
    else {
      place(at === 'left' ? wordmark(W - M - mark, H - M - 3.3, mark) : wordmark(M, H - M - 3.3, mark));
      place(rows(d, list, at === 'left' ? W - M : M, M, at === 'left' ? 'r' : 'l', 't', W - M * 2 - size - 5));
    }
  } else {
    place(wordmark(M, H - M - 3.3, mark));
    place(rows(d, list, M, M, 'l', 't', W - M * 2));
  }
  return [...clear(drawArt(b.art, d.name), keep), ...out];
}

/** Words that had no room on the front and moved to the back. */
export const movedToBack = (d: CardDesign) => front(d).left;

/** Bare metal showing through solid ink. */
function bare(p: Prim): Prim {
  if (p.k === 'shape') return { ...p, tone: 'base' };
  if (p.k === 'dot') return { k: 'shape', tone: 'base', c: parsePath(`M${p.x - p.r} ${p.y}a${p.r} ${p.r} 0 1 0 ${p.r * 2} 0a${p.r} ${p.r} 0 1 0 ${-p.r * 2} 0Z`) };
  return { k: 'shape', tone: 'base', w: p.w, c: parsePath(p.p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + (p.closed ? 'Z' : '')) };
}

const kept = new Map<string, Prim[]>();
/** Everything on one side of a card, in the order it's laid down. Load the lettering first. */
export function composeFace(d: CardDesign, side: Side, url: string): Prim[] {
  const key = side + (side === 'back' ? url : '') + JSON.stringify(side === 'front' ? { ...d, back: 0 } : d);
  const hit = kept.get(key);
  if (hit) return hit;
  const out = side === 'front' ? front(d).prims : back(d, url);
  if (kept.size > 60) kept.delete(kept.keys().next().value!);
  kept.set(key, out);
  return out;
}
export { CARD_MM };
