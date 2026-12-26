/** lettering.ts — turns words into outlines, so the card is the same everywhere, including at the printer. */
import type { Font, Glyph } from 'opentype.js';
import { bounds, quad, type Cmd, type Prim, type Pt } from './geometry';

interface Face {
  label: string;
  file: string;
  /** The quiet face used for everything that isn't the name. */
  pair: 'sans' | 'mono' | 'marcellus';
  /** Evens out how large each face looks at the same size. */
  size: number;
  caps?: boolean;
  /** Joined-up writing: letters must never be spaced out. */
  joined?: boolean;
  /** Added weight, as a share of the capital height, so hairlines survive being printed. */
  bold?: number;
}

export const FACES = {
  sans: { label: 'Modern', file: 'geist-sans', pair: 'sans', size: 1 },
  dot: { label: 'Dotted', file: 'doto', pair: 'mono', size: 1.08, bold: 0.01 },
  bodoni: { label: 'Editorial', file: 'bodoni-moda', pair: 'sans', size: 1, bold: 0.012 },
  cormorant: { label: 'Bookish', file: 'cormorant-garamond', pair: 'marcellus', size: 1.06, bold: 0.018 },
  cinzel: { label: 'Roman', file: 'cinzel', pair: 'marcellus', size: 0.96, caps: true, bold: 0.01 },
  marcellus: { label: 'Carved', file: 'marcellus', pair: 'marcellus', size: 1, bold: 0.012 },
  italiana: { label: 'Milan', file: 'italiana', pair: 'marcellus', size: 1.02, bold: 0.03 },
  wide: { label: 'Wide', file: 'michroma', pair: 'sans', size: 0.78 },
  round: { label: 'Bubble', file: 'unbounded', pair: 'sans', size: 0.86 },
  tech: { label: 'Orbit', file: 'orbitron', pair: 'mono', size: 0.9 },
  mono: { label: 'Typewriter', file: 'dm-mono', pair: 'mono', size: 0.94, bold: 0.01 },
  odd: { label: 'Oddball', file: 'major-mono-display', pair: 'mono', size: 0.86 },
  syne: { label: 'Gallery', file: 'syne', pair: 'sans', size: 0.76 },
  anton: { label: 'Poster', file: 'anton', pair: 'sans', size: 1.12 },
  narrow: { label: 'Tall', file: 'league-gothic', pair: 'sans', size: 1.25 },
  stencil: { label: 'Stencil', file: 'saira-stencil-one', pair: 'mono', size: 0.96 },
  deco: { label: 'Deco', file: 'poiret-one', pair: 'sans', size: 1.04, bold: 0.04 },
  lime: { label: 'Cinema', file: 'limelight', pair: 'sans', size: 0.96 },
  neon: { label: 'Neon', file: 'monoton', pair: 'sans', size: 1.06, caps: true },
  line: { label: 'Wire', file: 'megrim', pair: 'mono', size: 1.04, bold: 0.035 },
  pixel: { label: 'Pixel', file: 'silkscreen', pair: 'mono', size: 0.86, caps: true },
  gothic: { label: 'Gothic', file: 'unifrakturcook', pair: 'marcellus', size: 1.12 },
  sign: { label: 'Signature', file: 'mrs-saint-delafield', pair: 'sans', size: 1.5, joined: true, bold: 0.03 },
  script: { label: 'Copperplate', file: 'pinyon-script', pair: 'marcellus', size: 1.3, joined: true, bold: 0.02 },
  allura: { label: 'Brush', file: 'allura', pair: 'sans', size: 1.35, joined: true, bold: 0.015 },
  pen: { label: 'Handwritten', file: 'homemade-apple', pair: 'sans', size: 0.92, joined: true },
} satisfies Record<string, Face>;

export type FaceKey = keyof typeof FACES;
export const FACE_KEYS = Object.keys(FACES) as FaceKey[];
export const faceOf = (k: FaceKey): Face => FACES[k] || FACES.sans;

// --- Loading --------------------------------------------------------------------

const fonts = new Map<FaceKey, { font: Font; cap: number }>();
const loading = new Map<FaceKey, Promise<void>>();
/** Tests read the files from disk; the site fetches them. */
let read = async (file: string): Promise<ArrayBuffer> => {
  const res = await fetch(`/fonts/${file}.woff`);
  if (!res.ok) throw new Error('Lettering didn’t load');
  return res.arrayBuffer();
};
export const readFontsWith = (f: typeof read) => void (read = f);

export function loadFace(k: FaceKey): Promise<void> {
  if (!FACES[k]) k = 'sans';
  let job = loading.get(k);
  if (!job) {
    job = Promise.all([import('opentype.js'), read(FACES[k].file)])
      .then(([m, buf]) => {
        // Bundlers and Node hand this package over in different wrappers.
        const ot = typeof m.parse === 'function' ? m : (m as unknown as { default: typeof m }).default;
        const font = ot.parse(buf);
        const h = toCmds(font.charToGlyph('H'), 0, 0, 1);
        fonts.set(k, { font, cap: bounds([{ k: 'shape', c: h }]).h || 0.7 });
      })
      .catch((e) => {
        loading.delete(k);
        throw e;
      });
    loading.set(k, job);
  }
  return job;
}
export const facesFor = (k: FaceKey): FaceKey[] => Array.from(new Set<FaceKey>([k, faceOf(k).pair, 'sans']));
export const faceReady = (k: FaceKey) => facesFor(k).every((f) => fonts.has(f));
export const loadFaces = (k: FaceKey) => Promise.all(facesFor(k).map(loadFace));

// --- Setting --------------------------------------------------------------------

function toCmds(g: Glyph, x: number, y: number, size: number): Cmd[] {
  const out: Cmd[] = [];
  let cx = 0;
  let cy = 0;
  for (const c of g.getPath(x, y, size).commands) {
    if (c.type === 'Z') out.push(['Z']);
    else if (c.type === 'Q') out.push(quad(cx, cy, c.x1, c.y1, c.x, c.y));
    else if (c.type === 'C') out.push(['C', c.x1, c.y1, c.x2, c.y2, c.x, c.y]);
    else out.push([c.type as 'M' | 'L', c.x, c.y]);
    if (c.type !== 'Z') [cx, cy] = [c.x, c.y];
  }
  return out;
}

export interface TextStyle {
  /** Height of a capital letter. */
  cap: number;
  face?: FaceKey;
  caps?: boolean;
  /** Extra space between letters, as a share of the capital height. */
  track?: number;
  /** Shrink to fit this width. */
  max?: number;
  /** Stretch to exactly `max` wide, but no taller than this. */
  growTo?: number;
  /** Outline only, this thick. */
  outline?: number;
}

export interface SetText {
  w: number;
  cap: number;
  /** Left end of the baseline. */
  draw: (x: number, y: number) => Prim[];
  /** The same letters, standing around a circle. */
  around: (cx: number, cy: number, r: number, mid: number, inside?: boolean) => Prim[];
}

/** Letters none of our faces can draw. Empty for everyday English and European names. */
export function missingLetters(s: string, k: FaceKey) {
  const all = [k, 'sans' as FaceKey].map((f) => fonts.get(f)?.font).filter(Boolean) as Font[];
  if (!all.length) return [];
  return Array.from(new Set(Array.from(s))).filter((ch) => ch.trim() && all.every((f) => !f.charToGlyphIndex(ch)));
}

export function setText(raw: string, o: TextStyle): SetText {
  const key = o.face || 'sans';
  const face = faceOf(key);
  const main = fonts.get(key) || fonts.get('sans');
  if (!main) return { w: 0, cap: o.cap, draw: () => [], around: () => [] };
  const text = (o.caps || face.caps ? raw.toUpperCase() : raw).replace(/\s+/g, ' ').trim();
  const backup = fonts.get('sans') || main;
  const track = face.joined ? 0 : (o.track || 0) * o.cap;

  // Runs of letters the chosen face has, with the plain face filling any gaps.
  const glyphs: { g: Glyph; f: { font: Font; cap: number }; x: number }[] = [];
  const size = (f: { cap: number }) => (o.cap / f.cap) * (f === main ? face.size : 1);
  let x = 0;
  const runs: { f: { font: Font; cap: number }; s: string }[] = [];
  for (const ch of Array.from(text)) {
    const f: { font: Font; cap: number } = ch === ' ' || main.font.charToGlyphIndex(ch) ? main : backup;
    if (f === backup && f !== main && !backup.font.charToGlyphIndex(ch)) continue;
    const last = runs[runs.length - 1];
    if (last && last.f === f) last.s += ch;
    else runs.push({ f, s: ch });
  }
  for (const { f, s } of runs) {
    const em = size(f) / f.font.unitsPerEm;
    const gs = f.font.stringToGlyphs(s, { features: { liga: !track, rlig: true } });
    gs.forEach((g, i) => {
      if (i) x += f.font.getKerningValue(gs[i - 1], g) * em;
      glyphs.push({ g, f, x });
      x += g.advanceWidth * em + track;
    });
  }
  const full = Math.max(0, x - track);
  let k = 1;
  if (o.max && full > o.max) k = o.max / full;
  if (o.growTo && o.max && full) k = Math.min(o.max / full, o.growTo / o.cap);

  const style = o.outline ? { w: o.outline } : {};
  const extra = o.outline ? 0 : (face.bold || 0) * o.cap * k;
  /** A letter, plus a fine line round it in faces too thin to print as they are. */
  const weigh = (c: Cmd[], f: unknown): Prim[] => (!c.length ? [] : extra && f === main ? [{ k: 'shape', c }, { k: 'shape', c, w: extra }] : [{ k: 'shape', c, ...style }]);
  return {
    w: full * k,
    cap: o.cap * k,
    draw: (x0, y0) => glyphs.flatMap(({ g, f, x: gx }) => weigh(toCmds(g, x0 + gx * k, y0, size(f) * k), f)),
    around: (cx, cy, r, mid, inside) =>
      glyphs.flatMap(({ g, f, x: gx }) => {
          const half = (g.advanceWidth * size(f) * k) / f.font.unitsPerEm / 2;
          const a = (inside ? -1 : 1) * ((gx * k + half - (full * k) / 2) / r) + mid;
          const turn = inside ? a - Math.PI / 2 : a + Math.PI / 2;
          const at: Pt = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
          const c = toCmds(g, -half, 0, size(f) * k).map((s) =>
            s[0] === 'Z' ? s : ([s[0], ...pairs(s.slice(1) as number[], (px, py) => [at[0] + px * Math.cos(turn) - py * Math.sin(turn), at[1] + px * Math.sin(turn) + py * Math.cos(turn)])] as Cmd),
          );
          return weigh(c, f);
        }),
  };
}
const pairs = (n: number[], f: (x: number, y: number) => Pt) => {
  const out: number[] = [];
  for (let i = 0; i < n.length; i += 2) out.push(...f(n[i], n[i + 1]));
  return out;
};
