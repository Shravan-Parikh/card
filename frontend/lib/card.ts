/**
 * card.ts — what a Supremo card is, and how its two faces are engraved.
 * All measurements are millimetres on a standard 85.6 × 54 card.
 */
import QRCode from 'qrcode';
import { MARK_PATHS, MARK_STROKE, WORD_BOX, WORD_LETTERS, WORD_STROKE } from './brand';

export type Finish = 'black' | 'silver';
export type Lettering = 'plain' | 'dot';
export type Side = 'front' | 'back';

export interface CardDesign {
  name: string;
  line: string;
  finish: Finish;
  lettering: Lettering;
  qr: boolean;
}

export const DEFAULT_CARD: CardDesign = { name: '', line: '', finish: 'black', lettering: 'plain', qr: true };
export const CARD_MM = { w: 85.6, h: 54, r: 3.2, depth: 0.8 };
export const NAME_MAX = 32;
export const LINE_MAX = 40;

const MARGIN = 6.4;

export const FINISHES: Record<Finish, { label: string; base: string; ink: string; swatch: string }> = {
  black: { label: 'Black', base: '#303034', ink: '#f0f1f4', swatch: 'linear-gradient(135deg,#4a4a4f,#0d0d0e 55%,#2c2c30)' },
  silver: { label: 'Silver', base: '#d3d4d8', ink: '#141416', swatch: 'linear-gradient(135deg,#fafafb,#a9abb1 55%,#e4e5e8)' },
};

/** Name → URL handle, the same rule sign-up uses. */
export const toHandle = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/^(adv|dr|mr|ms|mrs)\.?\s+/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 30)
    .replace(/^-+|-+$/g, '');

// --- Kept on this device until the visitor has an account ---------------------

const KEY = 'supremo_card';

export function loadCard(): CardDesign | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_CARD, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

export function storeCard(d: CardDesign) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* private mode: the design just won't survive a reload */
  }
}

export function forgetCard() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing stored */
  }
}

// --- Engraving ------------------------------------------------------------------

/** One face is drawn three ways: its colour, how rough it is, and how deep. */
export type Layer = 'color' | 'rough' | 'depth';

const fontFor = (l: Lettering, mm: number) =>
  l === 'dot' ? `900 ${mm * 1.12}px "Doto Variable"` : `500 ${mm}px "Geist Variable"`;

export const loadCardFonts = () =>
  Promise.all([document.fonts.load(fontFor('plain', 20)), document.fonts.load(fontFor('dot', 20))]).catch(() => []);

function strokes(ctx: CanvasRenderingContext2D, paths: { d: string; x: number }[], width: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (const p of paths) {
    ctx.save();
    ctx.translate(p.x, 0);
    ctx.stroke(new Path2D(p.d));
    ctx.restore();
  }
}

function fitText(ctx: CanvasRenderingContext2D, text: string, l: Lettering, mm: number, maxWidth: number) {
  ctx.font = fontFor(l, mm);
  const w = ctx.measureText(text).width;
  if (w > maxWidth) ctx.font = fontFor(l, (mm * maxWidth) / w);
}

/** Horizontal brushing, as grey streaks around `mid`. Seeded so it never flickers between redraws. */
function brush(ctx: CanvasRenderingContext2D, mid: number, spread: number) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = `rgb(${mid},${mid},${mid})`;
  ctx.fillRect(0, 0, width, height);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < height * 5; i++) {
    const v = Math.round(mid + (rnd() - 0.5) * 2 * spread);
    ctx.fillStyle = `rgba(${v},${v},${v},.55)`;
    ctx.fillRect(rnd() * width - width * 0.3, rnd() * height, width * (0.2 + rnd() * 0.8), 1);
  }
}

const brushed = new Map<string, HTMLCanvasElement>();
function brushedCopy(ctx: CanvasRenderingContext2D, mid: number, spread: number) {
  const { width, height } = ctx.canvas;
  const key = `${width}-${mid}-${spread}`;
  let src = brushed.get(key);
  if (!src) {
    src = document.createElement('canvas');
    src.width = width;
    src.height = height;
    brush(src.getContext('2d')!, mid, spread);
    brushed.set(key, src);
  }
  ctx.drawImage(src, 0, 0);
}

export function drawFace(ctx: CanvasRenderingContext2D, side: Side, d: CardDesign, url: string, layer: Layer) {
  const f = FINISHES[d.finish];
  const px = ctx.canvas.width / CARD_MM.w;
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // `ink` is engraved metal, `base` is the untouched finish.
  let ink = f.ink;
  let base = f.base;
  if (layer === 'color') {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  } else if (layer === 'rough') {
    const mid = d.finish === 'black' ? 62 : 70;
    brushedCopy(ctx, mid, 26);
    ink = d.finish === 'black' ? 'rgb(120,120,120)' : 'rgb(190,190,190)';
    base = `rgb(${mid},${mid},${mid})`;
  } else {
    brushedCopy(ctx, 200, 14);
    ink = 'rgb(120,120,120)';
    base = 'rgb(200,200,200)';
  }

  ctx.setTransform(px, 0, 0, px, 0, 0);
  ctx.textBaseline = 'alphabetic';
  const { w, h } = CARD_MM;

  if (side === 'front') {
    ctx.save();
    const s = 10.5 / 58;
    ctx.translate(MARGIN - 14.5 * s, MARGIN - 3.5 * s);
    ctx.scale(s, s);
    strokes(ctx, MARK_PATHS.map((p) => ({ d: p, x: 0 })), MARK_STROKE, ink);
    ctx.restore();

    ctx.fillStyle = ink;
    const max = w - MARGIN * 2;
    const line = d.line.trim();
    fitText(ctx, d.name.trim() || 'Your name', d.lettering, 7, max);
    ctx.letterSpacing = d.lettering === 'plain' ? '-0.12px' : '0px';
    ctx.fillText(d.name.trim() || 'Your name', MARGIN, h - MARGIN - (line ? 5.4 : 0.3));
    ctx.letterSpacing = '0px';
    if (line) {
      fitText(ctx, line, 'plain', 3.1, max);
      ctx.fillText(line, MARGIN, h - MARGIN);
    }
    return;
  }

  ctx.save();
  const s = 26 / WORD_BOX.w;
  ctx.translate(MARGIN - WORD_BOX.x * s, h - MARGIN - 30.5 * s + 14 * s);
  ctx.scale(s, s);
  strokes(ctx, WORD_LETTERS, WORD_STROKE, ink);
  ctx.restore();

  if (d.qr) {
    const { size, data } = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
    // Dark modules on a light ground either way: many scanners can't read the reverse.
    const plate = d.finish === 'black';
    const box = 30;
    const quiet = plate ? 2.4 : 0;
    const x0 = w - MARGIN - box;
    const y0 = (h - box) / 2;
    if (plate) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(x0, y0, box, box, 1.2);
      ctx.fill();
    }
    ctx.fillStyle = plate ? base : ink;
    const m = (box - quiet * 2) / size;
    ctx.beginPath();
    for (let r = 0; r < size; r++)
      for (let c = 0; c < size; c++)
        if (data[r * size + c]) ctx.rect(x0 + quiet + c * m, y0 + quiet + r * m, m * 1.02, m * 1.02);
    ctx.fill();
  }
}

export const cardLabel = (d: CardDesign, side: Side) =>
  `${FINISHES[d.finish].label} metal card, ${side}, ${side === 'front' ? `engraved ${d.name || 'Your name'}` : d.qr ? 'with a QR code' : 'plain'}`;
