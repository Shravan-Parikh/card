/** render.ts — draws a composed face, on a canvas for the screen or as paths for a file. */
import { CARD_MM, FINISHES, INKS, inkOf, type CardDesign, type Side } from './index';
import { composeFace } from './compose';
import type { Prim, Tone } from './geometry';

export interface PathGroup {
  tone: Tone;
  /** Outline width in mm, or 0 for a filled shape. */
  w: number;
  eo: boolean;
  d: string;
}
const f = (n: number) => String(Math.round(n * 1000) / 1000);

/** Same-looking shapes joined into single paths, keeping what overlaps in order. */
export function toPaths(prims: Prim[]): PathGroup[] {
  const out: PathGroup[] = [];
  let open = new Map<string, { g: PathGroup; d: string[] }>();
  const flush = () => {
    open.forEach(({ g, d }) => out.push({ ...g, d: d.join('') }));
    open = new Map();
  };
  let tone: Tone = 'ink';
  for (const p of prims) {
    const t: Tone = (p.k === 'shape' && p.tone) || 'ink';
    if (t !== tone) {
      flush();
      tone = t;
    }
    const w = p.k === 'dot' ? 0 : p.w || 0;
    const eo = p.k === 'shape' && !p.w && Boolean(p.eo);
    const key = `${w.toFixed(3)}${eo}`;
    let e = open.get(key);
    if (!e) open.set(key, (e = { g: { tone, w, eo, d: '' }, d: [] }));
    if (p.k === 'dot') e.d.push(`M${f(p.x - p.r)} ${f(p.y)}a${f(p.r)} ${f(p.r)} 0 1 0 ${f(p.r * 2)} 0a${f(p.r)} ${f(p.r)} 0 1 0 ${f(-p.r * 2)} 0Z`);
    else if (p.k === 'line') e.d.push(p.p.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('') + (p.closed ? 'Z' : ''));
    else e.d.push(p.c.map((s) => s[0] + (s.slice(1) as number[]).map(f).join(' ')).join(''));
  }
  flush();
  return out;
}

const ready = new WeakMap<Prim[], { g: PathGroup; path: Path2D }[]>();
function paths(prims: Prim[]) {
  let p = ready.get(prims);
  if (!p) ready.set(prims, (p = toPaths(prims).map((g) => ({ g, path: new Path2D(g.d) }))));
  return p;
}

/** Draw a face. Leave `base` out to cut bare metal clean through to whatever is behind the canvas. */
export function paint(ctx: CanvasRenderingContext2D, prims: Prim[], ink: string, base?: string, k = ctx.canvas.width / CARD_MM.w) {
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { g, path } of paths(prims)) {
    const cut = g.tone === 'base' && !base;
    const color = g.tone === 'ink' || cut ? ink : base!;
    ctx.globalCompositeOperation = cut ? 'destination-out' : 'source-over';
    if (g.w) {
      ctx.strokeStyle = color;
      ctx.lineWidth = g.w;
      ctx.stroke(path);
    } else {
      ctx.fillStyle = color;
      ctx.fill(path, g.eo ? 'evenodd' : 'nonzero');
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// --- The metal itself -------------------------------------------------------------

/** One face is drawn three ways: its colour, how rough it is, and how deep. */
export type Layer = 'color' | 'rough' | 'depth';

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
  const { dark, base } = FINISHES[d.finish];
  const { width, height } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const prims = composeFace(d, side, url);
  if (layer === 'color') {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    paint(ctx, prims, INKS[inkOf(d)].color, base);
  } else if (layer === 'rough') {
    const mid = dark ? 62 : 70;
    brushedCopy(ctx, mid, 26);
    paint(ctx, prims, dark ? 'rgb(120,120,120)' : 'rgb(190,190,190)', `rgb(${mid},${mid},${mid})`);
  } else {
    brushedCopy(ctx, 200, 14);
    paint(ctx, prims, 'rgb(120,120,120)', 'rgb(200,200,200)');
  }
}
