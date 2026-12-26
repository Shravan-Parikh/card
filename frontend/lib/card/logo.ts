/** logo.ts — turns an uploaded picture of a logo into clean outlines that can be engraved. */
import { simplify, trace } from './geometry';

export interface LogoPicture {
  /** 0–255 per pixel, high where the logo is. */
  ink: Uint8ClampedArray;
  w: number;
  h: number;
  /** The level that best separates the logo from its background. */
  level: number;
}

const SIDE = 640;
const PATH_MAX = 48_000;

/** Read a picture and work out which part of it is the logo. */
export async function readLogo(file: File): Promise<LogoPicture> {
  if (file.size > 12 * 1024 * 1024) throw new Error('That file is over 12 MB. Try a smaller one.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error('We couldn’t open that file. Use a PNG, JPG, WebP or SVG.');
    });
    const iw = img.naturalWidth || 600;
    const ih = img.naturalHeight || 600;
    const k = SIDE / Math.max(iw, ih);
    const w = Math.max(8, Math.round(iw * k));
    const h = Math.max(8, Math.round(ih * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return separate(ctx.getImageData(0, 0, w, h).data, w, h);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function separate(px: Uint8ClampedArray, w: number, h: number): LogoPicture {
  const n = w * h;
  const ink = new Uint8ClampedArray(n);
  let clearPx = 0;
  for (let i = 0; i < n; i++) if (px[i * 4 + 3] < 40) clearPx++;
  if (clearPx > n * 0.02) {
    // A see-through background: the logo is whatever isn't see-through.
    for (let i = 0; i < n; i++) ink[i] = px[i * 4 + 3];
    return { ink, w, h, level: 128 };
  }
  // Otherwise the background is the colour round the edge, and the logo is what differs from it.
  const edge: number[][] = [[], [], []];
  const take = (i: number) => edge.forEach((e, c) => e.push(px[i * 4 + c]));
  for (let x = 0; x < w; x++) take(x), take((h - 1) * w + x);
  for (let y = 0; y < h; y++) take(y * w), take(y * w + w - 1);
  const bg = edge.map((e) => e.sort((a, b) => a - b)[e.length >> 1]);
  let top = 1;
  const far = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    far[i] = Math.hypot(px[i * 4] - bg[0], px[i * 4 + 1] - bg[1], px[i * 4 + 2] - bg[2]);
    if (far[i] > top) top = far[i];
  }
  for (let i = 0; i < n; i++) ink[i] = (far[i] / top) * 255;
  return { ink, w, h, level: otsu(ink) };
}

/** The threshold that splits the values into two groups most cleanly. */
function otsu(v: Uint8ClampedArray) {
  const hist = new Array(256).fill(0);
  v.forEach((x) => hist[x]++);
  const total = v.length;
  const sum = hist.reduce((s, c, i) => s + c * i, 0);
  let below = 0;
  let sumBelow = 0;
  let best = 0;
  let from = 128;
  let to = 128;
  for (let t = 0; t < 255; t++) {
    below += hist[t];
    sumBelow += t * hist[t];
    if (!below || below === total) continue;
    const d = sumBelow / below - (sum - sumBelow) / (total - below);
    const score = below * (total - below) * d * d;
    if (score > best * 1.0001) {
      best = score;
      from = to = t;
    } else if (score > best * 0.9999) to = t;
  }
  return Math.max(24, Math.min(231, (from + to) / 2));
}

/**
 * Outline the logo as SVG path text, 100 units tall. `detail` from −1 to 1 moves
 * the threshold: more keeps faint parts, less drops them.
 */
export function traceLogo({ ink, w, h, level }: LogoPicture, detail = 0, invert = false): string {
  const cut = Math.max(8, Math.min(247, detail > 0 ? level - (level - 8) * detail : level - (247 - level) * detail));
  // A border of nothing, so shapes touching the edge still close.
  const W = w + 2;
  const H = h + 2;
  const v = new Float32Array(W * H).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[(y + 1) * W + x + 1] = (invert ? cut - ink[y * w + x] : ink[y * w + x] - cut) || -0.01;
  const loops = trace(v, W - 1, H - 1).filter((l) => l.closed && Math.abs(area(l.p)) > 6);
  if (!loops.length) return '';
  const xs = loops.flatMap((l) => l.p.map((p) => p[0]));
  const ys = loops.flatMap((l) => l.p.map((p) => p[1]));
  const x0 = xs.reduce((a, b) => Math.min(a, b));
  const y0 = ys.reduce((a, b) => Math.min(a, b));
  const k = 100 / Math.max(1, ys.reduce((a, b) => Math.max(a, b)) - y0);
  // Smooth more and more until it's small enough to store.
  for (let tol = 0.35; ; tol *= 1.6) {
    const d = loops
      .map((l) => simplify([...l.p, l.p[0]], tol).slice(0, -1))
      .filter((p) => p.length > 2)
      .map((p) => p.map(([x, y], i) => `${i ? 'L' : 'M'}${+((x - x0) * k).toFixed(2)} ${+((y - y0) * k).toFixed(2)}`).join('') + 'Z')
      .join('');
    if (d.length <= PATH_MAX || tol > 12) return d.length <= PATH_MAX ? d : '';
  }
}
const area = (p: [number, number][]) => p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0) / 2;
