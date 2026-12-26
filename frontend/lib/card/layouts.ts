/**
 * layouts.ts — the ways a name can sit on a card. Each layout places the words
 * and says nothing about the artwork, which is cleared away around them.
 * Anything a layout doesn't place itself (a logo, the company) finds a free corner.
 */
import { initialsOf, type CardDesign } from './index';
import { H, W, bounds, circleCmds, line, mapPrim, overlaps, grow, parsePath, poly, rectPts, ring, roundRect, seg, type Box, type Prim } from './geometry';
import { faceOf, setText, type SetText, type TextStyle } from './lettering';
import { MARK_PATHS, MARK_STROKE } from '../brand';
import { SYMBOLS } from './symbols';

const M = 6.4;

interface Item {
  w: number;
  h: number;
  /** Space above, when something sits above. */
  gap: number;
  draw: (x: number, y: number) => Prim[];
}
interface Spot {
  x: number;
  y: number;
  h: 'l' | 'c' | 'r';
  v: 't' | 'm' | 'b';
}

export class Page {
  words: Prim[] = [];
  keep: Box[] = [];
  /** Words the layout has dealt with, and words it chose to leave off. */
  used = new Set<string>();
  left = new Set<'line' | 'company' | 'details'>();
  name: string;
  first: string;
  last: string;
  initials: string;
  constructor(public d: CardDesign) {
    this.name = d.name.trim() || 'Your Name';
    const w = this.name.split(/\s+/);
    this.last = w.length > 1 ? w[w.length - 1] : '';
    this.first = w.length > 1 ? w.slice(0, -1).join(' ') : this.name;
    this.initials = initialsOf(this.name);
  }

  private text(s: string, o: TextStyle & { gap?: number }): Item | null {
    if (!s.trim()) return null;
    const t: SetText = setText(s, o);
    if (!t.w) return null;
    return { w: t.w, h: t.cap, gap: o.gap ?? 2.4, draw: (x, y) => t.draw(x, y + t.cap) };
  }
  /** Words in the design's own lettering. */
  big(s: string, cap: number, o: Partial<TextStyle> & { gap?: number } = {}) {
    return this.text(s, { cap: cap * this.d.size, face: this.d.face, max: W - M * 2, ...o });
  }
  /** Words in the quiet companion face. */
  small(s: string, cap = 1.5, o: Partial<TextStyle> & { gap?: number } = {}) {
    return this.text(s, { cap: cap * (0.5 + this.d.size / 2), face: faceOf(this.d.face).pair, max: W - M * 2, caps: true, track: 0.42, ...o });
  }
  plain(s: string, cap = 1.75, o: Partial<TextStyle> & { gap?: number } = {}) {
    return this.small(s, cap, { caps: false, track: 0.02, ...o });
  }
  line(o: Partial<TextStyle> & { gap?: number; cap?: number; plain?: boolean } = {}) {
    this.used.add('line');
    return o.plain ? this.plain(this.d.line, o.cap ?? 1.85, o) : this.small(this.d.line, o.cap, o);
  }
  company(o: Partial<TextStyle> & { gap?: number; cap?: number; plain?: boolean } = {}) {
    this.used.add('company');
    return o.plain ? this.plain(this.d.company, o.cap ?? 1.85, o) : this.small(this.d.company, o.cap, o);
  }
  rule(w: number, gap = 3, t = 0.25): Item {
    return { w, h: 0, gap, draw: (x, y) => [seg(x, y, x + w, y, t)] };
  }
  /** The logo, emblem or initials, this tall. Null when the customer wants none. */
  mark(h: number, gap = 3): Item | null {
    this.used.add('mark');
    const p = markPrims(this.d, h * this.d.mark.size, this.initials);
    if (!p) return null;
    return { w: p.w, h: p.h, gap, draw: (x, y) => p.prims.map((q) => mapPrim(q, (a, b) => [a + x, b + y])) };
  }

  /** Stack items at a spot, and keep artwork off them. */
  block(at: Spot, items: (Item | null)[], pad = 2.6) {
    const list = items.filter(Boolean) as Item[];
    if (!list.length) return;
    const total = list.reduce((t, it, i) => t + it.h + (i ? it.gap : 0), 0);
    let y = at.v === 't' ? at.y : at.v === 'b' ? at.y - total : at.y - total / 2;
    const out: Prim[] = [];
    list.forEach((it, i) => {
      if (i) y += it.gap;
      out.push(...it.draw(at.h === 'l' ? at.x : at.h === 'r' ? at.x - it.w : at.x - it.w / 2, y));
      y += it.h;
    });
    this.add(out, pad);
  }
  /** Leave these off this side; they'll be on the back instead. */
  skip(...k: ('line' | 'company')[]) {
    k.forEach((x) => {
      this.used.add(x);
      if (this.d[x].trim()) this.left.add(x);
    });
  }
  add(prims: Prim[], pad: number | null = 2.6) {
    this.words.push(...prims);
    if (pad !== null && prims.length) this.keep.push(grow(bounds(prims), pad));
  }
  /** Whatever the layout left out goes to the first corner with room for it. */
  finish() {
    const tuck = (it: Item | null, order: [Spot['h'], Spot['v']][], k?: 'line' | 'company') => {
      if (!it) return;
      for (const [h, v] of order) {
        const x = h === 'l' ? M : h === 'r' ? W - M - it.w : (W - it.w) / 2;
        const y = v === 't' ? M : v === 'b' ? H - M - it.h : (H - it.h) / 2;
        const p = it.draw(x, y);
        const box = grow(bounds(p), 1.2);
        if (!this.keep.some((k) => overlaps(k, box))) return this.add(p);
      }
      if (k) this.left.add(k);
    };
    const all: [Spot['h'], Spot['v']][] = [['l', 't'], ['r', 't'], ['r', 'b'], ['l', 'b'], ['c', 't'], ['c', 'b']];
    if (!this.used.has('mark')) tuck(this.mark(8), all);
    if (!this.used.has('line')) tuck(this.line({ max: 34 }), [['r', 'b'], ['l', 'b'], ['r', 't'], ['l', 't'], ['c', 'b'], ['c', 't']], 'line');
    if (!this.used.has('company')) tuck(this.company({ max: 34 }), [['r', 't'], ['l', 't'], ['r', 'b'], ['l', 'b'], ['c', 't'], ['c', 'b']], 'company');
  }
}

// --- Logos ------------------------------------------------------------------------

/** Outline of the chosen logo, `h` tall, starting at 0,0. */
export function markPrims(d: CardDesign, h: number, initials: string): { prims: Prim[]; w: number; h: number } | null {
  const m = d.mark;
  if (m.kind === 'none' || (m.kind === 'logo' && !m.path)) return null;
  if (m.kind === 'initials') {
    const t = setText(initials, { cap: h, face: d.face, max: W * 0.8 });
    const p = t.draw(0, t.cap);
    const b = bounds(p);
    return { prims: p.map((q) => mapPrim(q, (x, y) => [x - b.x, y - b.y])), w: b.w, h: b.h };
  }
  if (m.kind === 'logo') {
    const c = parsePath(m.path);
    const b = bounds([{ k: 'shape', c }]);
    // Very wide logos are held to a sensible width instead of the full height.
    const s = Math.min(h / b.h, (h * 3.6) / b.w);
    return { prims: [mapPrim({ k: 'shape', c, eo: true }, (x, y) => [(x - b.x) * s, (y - b.y) * s])], w: b.w * s, h: b.h * s };
  }
  const symbol = m.kind === 'symbol' ? SYMBOLS[m.symbol] : null;
  const paths = symbol ? [symbol.d] : MARK_PATHS;
  const w = symbol ? 1.5 : MARK_STROKE;
  const raw: Prim[] = paths.map((q) => ({ k: 'shape', c: parsePath(q), w }));
  const b = bounds(raw);
  const s = h / b.h;
  return { prims: raw.map((q) => mapPrim(q, (x, y) => [(x - b.x) * s, (y - b.y) * s], s)), w: b.w * s, h };
}

/** The same drawing in bare metal, for use on top of solid ink. */
const cut = (p: Prim[]): Prim[] =>
  p.map((q) => (q.k === 'shape' ? { ...q, tone: 'base' } : q.k === 'dot' ? { k: 'shape', c: circleCmds(q.x, q.y, q.r), tone: 'base' } : { k: 'shape', w: q.w, tone: 'base', c: parsePath(q.p.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + (q.closed ? 'Z' : '')) }));

// --- Layouts ----------------------------------------------------------------------

type Draw = (p: Page) => void;
const bl: Spot = { x: M, y: H - M, h: 'l', v: 'b' };
const tl: Spot = { x: M, y: M, h: 'l', v: 't' };
const br: Spot = { x: W - M, y: H - M, h: 'r', v: 'b' };
const tr: Spot = { x: W - M, y: M, h: 'r', v: 't' };
const mid: Spot = { x: W / 2, y: H / 2, h: 'c', v: 'm' };

export const LAYOUTS = {
  corner: ['Corner', (p) => { p.block(bl, [p.big(p.name, 4.2), p.line({ plain: true, gap: 2.8 })]); p.block(tl, [p.mark(9.5)]); }],
  cornerRight: ['Right corner', (p) => { p.block(br, [p.big(p.name, 4.2), p.line({ plain: true, gap: 2.8 })]); p.block(tl, [p.mark(9.5)]); }],
  top: ['Top', (p) => { p.block(tl, [p.big(p.name, 4.2), p.line({ plain: true, gap: 2.8 })]); p.block(bl, [p.mark(8)]); }],
  center: ['Centred', (p) => p.block(mid, [p.mark(9), p.big(p.name, 4.4, { gap: 5 }), p.line({ gap: 3.6 }), p.company({ gap: 2.6, cap: 1.25 })], 3.4)],
  ruled: ['Ruled', (p) => p.block(mid, [p.big(p.name, 4.6, { caps: true, track: 0.3 }), p.rule(11, 4.2), p.line({ gap: 4 })], 3.4)],
  crest: ['Crest', (p) => { const two = p.d.mark.kind === 'none' || p.d.mark.kind === 'supremo'; p.block(mid, [two ? (p.used.add('mark'), p.big(p.initials, 14, { track: 0.04 })) : p.mark(14), p.big(p.name, 2.8, { caps: true, track: 0.4, gap: 5.2 }), p.line({ gap: 3, cap: 1.3 })], 3.4); }],
  wordmark: ['Wordmark', (p) => p.block(mid, [p.big(p.name, 20, { growTo: 13 * p.d.size, max: W - M * 2 }), p.line({ gap: 4.6 })], 3)],
  footer: ['Full width', (p) => { p.block({ x: M, y: H - M, h: 'l', v: 'b' }, [p.big(p.name, 20, { growTo: 14 * p.d.size, max: W - M * 2 })]); const m = p.mark(8); p.block(tl, [m || p.line({ plain: true })]); p.block(tr, m ? [p.line({ plain: true }), p.company({ plain: true })] : [p.company({ plain: true })]); }],
  stacked: ['Stacked', (p) => p.block(mid, [p.big(p.first, 9, { caps: true, track: 0.14, max: 66 }), p.big(p.last, 3.4, { caps: true, track: 0.9, gap: 4 }), p.line({ gap: 5, cap: 1.3 })], 3.4)],
  tower: ['Two lines', (p) => { p.block(bl, [p.big(p.first, 8.4, { max: 62 }), p.big(p.last, 8.4, { max: 62, gap: 3.6 }), p.line({ plain: true, gap: 4 })]); }],
  billboard: ['Billboard', (p) => { const w = W - 8; p.block({ x: 4, y: H / 2, h: 'l', v: 'm' }, [p.big(p.first, 40, { growTo: p.last ? 20 : 34, max: w, caps: true }), p.big(p.last, 40, { growTo: 20, max: w, caps: true, gap: 3.4 })], 2); p.skip('line', 'company'); p.used.add('mark'); }],
  outline: ['Outline', (p) => { p.block({ x: M, y: H / 2, h: 'l', v: 'm' }, [p.big(p.first, 40, { growTo: 14, max: W - M * 2, caps: true, outline: 0.3 }), p.big(p.last, 40, { growTo: 14, max: W - M * 2, caps: true, gap: 4 })], 2.4); }],
  split: ['Split', (p) => { const x = 32; const it = p.d.mark.kind === 'none' ? (p.used.add('mark'), p.big(p.initials, 11, { max: 20 })) : p.mark(12); p.block({ x: 19, y: H / 2, h: 'c', v: 'm' }, [it]); p.add([seg(x, 14, x, H - 14, 0.25)], 1); p.block({ x: x + 5.6, y: H / 2, h: 'l', v: 'm' }, [p.big(p.name, 3.7, { max: W - x - 5.6 - M }), p.line({ gap: 3.4, max: W - x - 5.6 - M }), p.company({ gap: 2.6, cap: 1.25, max: W - x - 5.6 - M })]); }],
  giant: ['Giant initial', (p) => { const t = setText(p.initials[0], { cap: 46, face: p.d.face, caps: true }); p.add(t.draw(W - M + 4 - t.w * 0.84, 27 + 23), 1); p.block(bl, [p.big(p.name, 3.5, { max: 38 }), p.line({ plain: true, gap: 2.6, max: 38 })]); p.block(tl, [p.mark(7)]); }],
  vertical: ['Sideways', (p) => { const t = setText(p.name, { cap: 5 * p.d.size, face: p.d.face, max: H - M * 2 }); const q = t.draw(0, 0); p.add(q.map((s) => mapPrim(s, (x, y) => [M + 5 * p.d.size + y, H - M - x])), 2.6); p.block(br, [p.line({ plain: true })]); }],
  whisper: ['Whisper', (p) => p.block(mid, [p.big(p.name, 1.9, { track: 0.5 }), p.line({ gap: 2.8, cap: 1.05 })], 4)],
  whisperCorner: ['Quiet corner', (p) => p.block(bl, [p.big(p.name, 1.9), p.line({ plain: true, cap: 1.45, gap: 2 })])],
  signature: ['Signature', (p) => p.block({ ...mid, y: 26 }, [p.big(p.name, 8.4, { max: 70 }), p.line({ gap: 7.4 })], 3)],
  lower: ['Low centre', (p) => { p.block({ x: W / 2, y: H - M, h: 'c', v: 'b' }, [p.big(p.name, 3.6, { caps: true, track: 0.42 }), p.line({ gap: 2.8, cap: 1.3 })]); }],
  tag: ['Tag', (p) => { const t = p.big(p.name, 2.5, { max: 60 })!; const w = t.w + 8; const h = 8.4; const y = H - M - h; p.add([line(roundRect(M, y, w, h, h / 2), 0.35, true), ...t.draw(M + 4, y + (h - t.h) / 2)], 1.6); p.block({ x: M + w + 3, y: y + h / 2, h: 'l', v: 'm' }, [p.line({ plain: true, max: W - M * 2 - w - 3 })]); }],
  plate: ['Nameplate', (p) => { const h = 15; p.add([poly(rectPts(-2, H - h, W + 4, h + 2))], 0); const n = p.big(p.name, 4, { max: W - M * 2 })!; const l = p.line({ plain: true, cap: 1.7 }); const beside = l && n.w + l.w + 5 < W - M * 2; const y = H - h / 2 - (l && !beside ? (n.h + 2.2 + l.h) / 2 : n.h / 2); p.add(cut(n.draw(M, y)), null); if (l) p.add(cut(beside ? l.draw(W - M - l.w, H - h / 2 - l.h / 2) : l.draw(M, y + n.h + 2.2)), null); }],
  panel: ['Side panel', (p) => { p.add([poly(rectPts(-2, -2, 30, H + 4))], 0); const it = p.d.mark.kind === 'none' ? (p.used.add('mark'), p.big(p.initials, 11, { max: 18 })) : p.mark(11); if (it) p.add(cut(it.draw(14 - it.w / 2, H / 2 - it.h / 2)), null); p.block({ x: 34, y: H - M, h: 'l', v: 'b' }, [p.big(p.name, 4, { max: W - 34 - M }), p.line({ plain: true, gap: 2.8, max: W - 34 - M })]); }],
  ticket: ['Boarding pass', (p) => {
    const f = (x: number, y: number, k: string, v: Item | null, u: string) => { p.used.add(u); if (v) p.block({ x, y, h: 'l', v: 't' }, [p.small(k, 1.1, { track: 0.25 }), { ...v, gap: 1.9 }], 1.4); };
    f(M + 2, 8.4, 'Name', p.big(p.name, 3.4, { max: 46 }), 'x');
    f(M + 2, 24, 'Role', p.plain(p.d.line, 1.9, { max: 46 }), 'line');
    f(M + 2, 37, 'With', p.plain(p.d.company, 1.9, { max: 46 }), 'company');
    p.used.add('mark'); p.block({ x: 71, y: H / 2, h: 'c', v: 'm' }, [p.mark(9) || p.big(p.initials, 6)], 1.4);
  }],
  terminal: ['Terminal', (p) => { p.block({ x: M, y: M, h: 'l', v: 't' }, [p.plain('$ whoami', 1.7), p.big(p.name.toLowerCase(), 3.8, { gap: 4 }), p.line({ plain: true, gap: 4, cap: 1.7 })].map((i) => i)); const y = H - M; p.add([...(p.plain('$', 1.7)?.draw(M, y - 1.7) || []), poly(rectPts(M + 3.2, y - 2.3, 1.5, 2.9))], 1.6); }],
  echo: ['Echo', (p) => { const n = 5; const t = (o: Partial<TextStyle>) => p.big(p.name, 40, { growTo: 7.2, max: W - M * 2, caps: true, ...o })!; const h = t({}).h; const g = Math.min(h * 0.5, (H - 8 - h * n) / (n - 1)); const y0 = (H - (h * n + g * (n - 1))) / 2; for (let i = 0; i < n; i++) p.add(t(i === 2 ? {} : { outline: 0.22 }).draw((W - t({}).w) / 2, y0 + i * (h + g)), 1.4); p.skip('line', 'company'); p.used.add('mark'); }],
  seal: ['Seal', (p) => { const [x, y, r] = [W / 2, H / 2, 17]; const s = [p.name, p.d.line || p.d.company].filter(Boolean); const cap = 2.3 * p.d.size; const top = setText(s[0], { cap, face: p.d.face, caps: !faceOf(p.d.face).joined, track: 0.3, max: r * 2.7 }); const low = s[1] ? setText(s[1], { cap: 1.6, face: faceOf(p.d.face).pair, caps: true, track: 0.3, max: r * 2 }) : null; p.used.add('line'); if (!p.d.line) p.used.add('company'); if (p.d.line && p.d.company) p.used.delete('company'); p.add([ring(x, y, r + 4.6, 0.35), ring(x, y, r - 2.6, 0.25), ...top.around(x, y, r, -Math.PI / 2), ...(low ? low.around(x, y, r + 1.6, Math.PI / 2, true) : [])], 2); p.block({ x, y, h: 'c', v: 'm' }, [p.mark(13) || p.big(p.initials, 9, { max: 20 })], 0); }],
  arc: ['Arch', (p) => { const r = 40; const t = setText(p.name, { cap: 4.6 * p.d.size, face: p.d.face, caps: !faceOf(p.d.face).joined, track: 0.18, max: 66 }); p.add(t.around(W / 2, 58, r - 4, -Math.PI / 2), 2.4); p.block({ x: W / 2, y: 36, h: 'c', v: 'm' }, [p.mark(9), p.line({ gap: 4 })]); }],
  statement: ['Statement', (p) => { const s = p.d.line.trim() || p.name; p.used.add('line'); const w = s.split(/\s+/); const rows: string[] = ['']; const per = Math.max(9, s.length / 3); w.forEach((x) => { if ((rows[rows.length - 1] + ' ' + x).trim().length > per + 3 && rows.length < 3) rows.push(x); else rows[rows.length - 1] = `${rows[rows.length - 1]} ${x}`.trim(); }); p.block(tl, rows.map((r, i) => p.big(r, 6.2, { gap: i ? 3.6 : 0, max: 72 }))); p.block(bl, [p.d.line.trim() ? p.plain(p.name, 2) : null]); }],
  define: ['Dictionary', (p) => { const said = p.name.toLowerCase().split(/\s+/).map((x) => (x.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$)?/g) || [x]).join('·')).join(' '); p.block({ x: M, y: H / 2, h: 'l', v: 'm' }, [p.big(p.name.toLowerCase(), 5.2, { max: 68 }), p.plain(`/ ${said} /   noun`, 1.6, { gap: 3.6 }), p.d.line ? p.plain(`1.  ${p.d.line}`, 1.8, { gap: 5 }) : null, p.d.company ? p.plain(`2.  See also: ${p.d.company}`, 1.8, { gap: 2.8 }) : null]); p.used.add('line'); p.used.add('company'); }],
  passport: ['Passport', (p) => { const k = (s: string) => s.normalize('NFKD').toUpperCase().replace(/[^A-Z ]/g, '').trim().replace(/ +/g, '<'); const row = (s: string) => s.slice(0, 32).padEnd(32, '<'); const z = (s: string, gap = 0) => setItem(row(s), gap); const setItem = (s: string, gap: number): Item => { const t = setText(s, { cap: 2, face: 'mono', max: W - M * 2, growTo: 3 }); return { w: t.w, h: t.cap, gap, draw: (x, y) => t.draw(x, y + t.cap) }; }; p.block({ x: M, y: H - M, h: 'l', v: 'b' }, [z(`P<${k(p.last || p.first)}<<${k(p.last ? p.first : '')}`), z((p.d.line ? k(p.d.line) + '<<' : '') + k(p.d.company), 2.6)]); p.block(tl, [p.big(p.name, 3.8), p.line({ plain: true, gap: 2.8 }), p.company({ plain: true, gap: 2.4 })]); p.used.add('mark'); p.block(tr, [p.mark(10)]); }],
  four: ['Four corners', (p) => { p.block(tl, [p.big(p.first, 3.2, { max: 40 }), p.big(p.last, 3.2, { max: 40, gap: 2.4 })]); p.block(br, [p.line({ plain: true })]); p.block(bl, [p.company({ plain: true })]); p.block(tr, [p.mark(7)]); }],
  edge: ['Edge to edge', (p) => { const [a, b] = [p.first, p.last]; p.block({ x: M, y: H / 2, h: 'l', v: 'm' }, [p.big(a, 4.4, { max: 38 })]); p.block({ x: W - M, y: H / 2, h: 'r', v: 'm' }, [p.big(b, 4.4, { max: 38 })]); p.block(bl, [p.line({ plain: true })]); }],
  bareMark: ['Logo only', (p) => { p.block(mid, [p.mark(20) || p.big(p.initials, 18)], 4); p.skip('line', 'company'); }],
} satisfies Record<string, [string, Draw]>;

export type LayoutKey = keyof typeof LAYOUTS;
export const LAYOUT_KEYS = Object.keys(LAYOUTS) as LayoutKey[];
export const layoutOf = (k: LayoutKey): [string, Draw] => LAYOUTS[k] || LAYOUTS.corner;
