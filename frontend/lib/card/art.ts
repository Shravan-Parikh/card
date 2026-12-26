/**
 * art.ts — the artwork a card can wear. Every pattern is drawn by a small
 * function, in solid lines and shapes thick enough to engrave.
 *
 * Each has a few variants (`v`), and leans to the right so words can sit on
 * the left; designs flip it when they need it elsewhere.
 */
import {
  BLEED, H, W, arcPts, clear, contour, curve, disc, dot, line, ngon, poly, random, noise, range, rectPts, ribbon, ring, roundRect, seg, starPts,
  type Prim, type Pt,
} from './geometry';

export interface Brush {
  r: () => number;
  n: (x: number, y: number) => number;
  v: number;
  /** The customer's name, A–Z only. Personal patterns are drawn from it. */
  name: string;
}
type Draw = (b: Brush) => Prim[];
export type Kind = 'lines' | 'dots' | 'shapes' | 'nature' | 'space' | 'tech' | 'heritage' | 'bold' | 'you' | 'frames';
export interface Art {
  label: string;
  kind: Kind;
  /** How many variants there are. */
  n: number;
  draw: Draw;
}

const X0 = -BLEED;
const X1 = W + BLEED;
const Y0 = -BLEED;
const Y1 = H + BLEED;
const PI = Math.PI;
const TAU = PI * 2;
const PAGE = { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 };
const { sin, cos, abs, max, min, hypot, floor, sqrt, pow, exp, atan2, round } = Math;
const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pick = <T,>(r: () => number, list: T[]) => list[floor(r() * list.length)];
const on = (x: number, y: number, pad = 0) => x > X0 - pad && x < X1 + pad && y > Y0 - pad && y < Y1 + pad;
const levels = (f: (x: number, y: number) => number, ls: number[], w = 0.22, nx = 120, ny = 78) =>
  ls.flatMap((l) => contour(f, l, PAGE, nx, ny).map((c) => line(c.p, w, c.closed)));
/** Break a line wherever `keep` says no. */
function only(p: Pt[], keep: (x: number, y: number) => boolean, w = 0.22): Prim[] {
  const out: Prim[] = [];
  let run: Pt[] = [];
  for (const q of p) {
    if (keep(q[0], q[1])) run.push(q);
    else {
      if (run.length > 1) out.push(line(run, w));
      run = [];
    }
  }
  if (run.length > 1) out.push(line(run, w));
  return out;
}
/** Rows of hills, nearest first: each hides what's behind it. */
function hills(rows: Pt[][], w = 0.22): Prim[] {
  const top = new Map<number, number>();
  const out: Prim[] = [];
  for (const row of rows) {
    const vis = new Set(row.filter(([x, y]) => y < (top.get(round(x * 10)) ?? Infinity)));
    out.push(...only(row, (x, y) => y < (top.get(round(x * 10)) ?? Infinity), w));
    vis.forEach(([x, y]) => top.set(round(x * 10), y));
  }
  return out;
}
const xs = (step: number) => curve((t) => [t, 0], X0, X1, round((X1 - X0) / step)).map((p) => p[0]);
const near = (r: () => number, count: number, gap: number, inside: (x: number, y: number) => boolean = () => true) => {
  const pts: Pt[] = [];
  for (let i = 0; i < count * 14 && pts.length < count; i++) {
    const p: Pt = [mix(X0, X1, r()), mix(Y0, Y1, r())];
    if (inside(p[0], p[1]) && pts.every((q) => hypot(q[0] - p[0], q[1] - p[1]) > gap)) pts.push(p);
  }
  return pts;
};
const spin = (p: Pt[], a: number, x: number, y: number): Pt[] =>
  p.map(([px, py]) => [x + (px - x) * cos(a) - (py - y) * sin(a), y + (px - x) * sin(a) + (py - y) * cos(a)]);
/** The part of a circle between two heights. */
const slab = (x: number, y: number, R: number, a: number, b: number): Prim => {
  const [p, q] = [Math.asin(clamp((a - y) / R, -1, 1)), Math.asin(clamp((b - y) / R, -1, 1))];
  return poly([...arcPts(x, y, R, p, q), ...arcPts(x, y, R, PI - q, PI - p)]);
};
const letters = (name: string) => (name || 'SUPREMO').split('').map((c) => c.charCodeAt(0) - 65);

const LINES: Record<string, [string, number, Draw]> = {
  horizon: ['Horizon', 4, ({ v }) => {
    if (v === 1) return range(24).map((i) => seg(X1 - 2 - pow(i / 23, 1.7) * 62, Y0, X1 - 2 - pow(i / 23, 1.7) * 62, Y1, 0.2));
    if (v === 2) return range(30).map((i) => { const d = pow(i / 29, 1.6) * 74; return seg(X1 - d, Y0, X1 + 56 - d, Y1, 0.2); });
    if (v === 3) return range(9).map((i) => seg(X0, 6 + i * 5.25, X1, 6 + i * 5.25, 0.2));
    return range(22).map((i) => seg(X0, Y1 - 1 - pow(i / 21, 1.8) * 46, X1, Y1 - 1 - pow(i / 21, 1.8) * 46, 0.22));
  }],
  waves: ['Waves', 5, ({ v }) => {
    const x = xs(0.8);
    const f = [
      (i: number, t: number) => 4 + i * 2.1 + sin(t * 0.13 + i * 0.22) * 3.4,
      (i: number, t: number) => 27 + (i - 12) * (0.35 + 1.9 * pow(clamp(t / W), 1.6)) + sin(t * 0.12) * 5,
      (i: number, t: number) => 27 + sin(t * 0.11 + i * 0.16) * (3 + i * 0.75),
      (i: number, t: number) => 30 + i * 1.1 + sin(t * 0.08 + i * 0.12) * 6 + sin(t * 0.19 - i * 0.09) * 2.4,
      (i: number, t: number) => 27 + (i - 12) * 2.3 * abs(sin(t * 0.0367 + 0.02)),
    ][v];
    return range(25).map((i) => line(x.map((t) => [t, f(i, t)]), 0.2));
  }],
  ridges: ['Pulsar', 4, ({ n, r, v }) => {
    const o = r() * 90;
    const c = [58, 42.8, 66, 42.8][v];
    const wide = [15, 24, 11, 60][v];
    const x = xs(0.5);
    return hills(range(26).map((i) => {
      const y = 50 - i * 1.55;
      return x.filter((t) => v === 3 || abs(t - c) < 28).map((t) => {
        const g = exp(-pow((t - c) / wide, 2));
        return [t, y - g * (1.2 + 9 * pow(abs(n(t * 0.22 + o, i * 0.43)), 1.1)) - abs(n(t * 0.9, i * 3.1)) * 0.35] as Pt;
      });
    }), 0.24);
  }],
  contours: ['Contours', 5, ({ n, r, v }) => {
    const o = r() * 60;
    const s = [0.032, 0.05, 0.022, 0.038, 0.06][v];
    return levels((x, y) => n(x * s + o, y * s * 1.2) + 0.35 * n(x * s * 2.1, y * s * 2.1 + o), range([13, 11, 19, 9, 8][v]).map((i) => -0.66 + i * ([0.105, 0.125, 0.07, 0.155, 0.17][v])), v === 3 ? 0.4 : 0.2, 150, 96);
  }],
  flow: ['Drift', 4, ({ n, r, v }) => {
    const o = r() * 60;
    const used = new Set<string>();
    const cell = v === 2 ? 1.5 : 0.95;
    const key = (x: number, y: number) => `${floor(x / cell)},${floor(y / cell)}`;
    const out: Prim[] = [];
    const starts = near(r, 420, 1.5);
    for (const [sx, sy] of starts) {
      let [x, y] = [sx, sy];
      const p: Pt[] = [];
      const mine: string[] = [];
      for (let i = 0; i < 90 && on(x, y, 2); i++) {
        const k = key(x, y);
        if (used.has(k) && !mine.includes(k)) break;
        if (!mine.includes(k)) mine.push(k);
        p.push([x, y]);
        const a = n(x * [0.022, 0.04, 0.03, 0.014][v] + o, y * 0.03) * [3.4, 5, 4, 6][v] + [0.2, 0, 1.2, -0.5][v];
        x += cos(a) * 0.55;
        y += sin(a) * 0.55;
      }
      if (p.length > 9) {
        mine.forEach((k) => used.add(k));
        out.push(v === 2 ? ribbon(p, (i) => 0.16 + 0.75 * sin((PI * i) / p.length)) : line(p, 0.22));
      }
    }
    return out;
  }],
  current: ['Current', 3, ({ v }) => {
    const [cx, cy, R] = [[60, 27, 11], [42.8, 27, 14], [70, 16, 17]][v];
    const f = (x: number, y: number) => {
      const q = max((x - cx) ** 2 + (y - cy) ** 2, 1);
      return (y - cy) * (1 - (R * R) / q);
    };
    return levels(f, range(47).map((i) => -46 + i * 2 + 0.01), 0.22, 150, 96).flatMap((l) => (l.k === 'line' ? only(l.p, (x, y) => hypot(x - cx, y - cy) > R + 0.3) : []));
  }],
  field: ['Magnet', 3, ({ v }) => {
    const a = [[52, 27, 76, 27], [66, 8, 66, 46], [20, 27, 66, 27]][v];
    return levels((x, y) => Math.log(max(hypot(x - a[0], y - a[1]), 0.6)) - Math.log(max(hypot(x - a[2], y - a[3]), 0.6)), range(25).map((i) => -2.4 + i * 0.2), 0.22, 170, 110);
  }],
  rays: ['Rays', 5, ({ v }) => {
    const [x, y, a0, a1, n, r0] = [[X1, Y0, PI / 2, PI, 34, 14], [W / 2, Y1, PI, TAU, 61, 12], [W + 6, 27, PI * 0.72, PI * 1.28, 40, 20], [X0, Y1, -PI / 2, 0, 46, 24], [64, 27, 0, TAU, 72, 8]][v];
    return range(n + 1).map((i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      const s = r0 + (i % 2 ? 5 : 0);
      return seg(x + cos(a) * s, y + sin(a) * s, x + cos(a) * 110, y + sin(a) * 110, 0.22);
    });
  }],
  moire: ['Moiré', 4, ({ v }) => {
    const [a, b, s] = ([[[58, 27], [66, 27], 1.15], [[42.8, 10], [42.8, 44], 1.3], [[70, 12], [74, 20], 1.0], [[30, 27], [55.6, 27], 1.5]] as [Pt, Pt, number][])[v];
    return [a, b].flatMap(([x, y]) => range(floor((v === 2 ? 34 : 24) / s)).map((i) => ring(x, y, 1 + i * s, 0.2)));
  }],
  rings: ['Rings', 5, ({ v }) => {
    if (v === 1) return range(9).map((i) => ring(W - 4, H - 2, 6 + i * 4.6, 0.3));
    if (v === 2) return range(26).map((i) => ring(W / 2, H / 2, 2 + i * 2, 0.2));
    if (v === 3) return range(12).map((i) => ring(60 + i * 1.6, 27, 3 + i * 1.75, 0.22));
    if (v === 4) return range(16).map((i) => ring(64, 27 - 14 + i * 1.75, 14, 0.2));
    return range(20).map((i) => ring(W + 2, Y0 + 2, 4 + pow(i, 1.28) * 1.3, 0.22));
  }],
  spiral: ['Spiral', 3, ({ v }) => {
    const [x, y, turns, s, p] = [[62, 27, 14, 1.55, 1], [W, H, 20, 2.5, 1], [60, 27, 9, 0.32, 2]][v];
    return [line(curve((t) => [x + cos(t) * pow(t / TAU, p) * s, y + sin(t) * pow(t / TAU, p) * s], 0, turns * TAU, turns * 80), 0.28)];
  }],
  guilloche: ['Banknote', 5, ({ v }) => {
    if (v === 1 || v === 4)
      return range(v === 1 ? 26 : 16).map((k) => line(xs(0.6).map((x) => {
        const e = v === 1 ? 7 + 4 * cos(x * 0.147) : 5 + 3.4 * sin(x * 0.3);
        return [x, (v === 1 ? 27 : 43) + e * sin(x * (v === 1 ? 0.22 : 0.15) + (k * TAU) / (v === 1 ? 26 : 16))];
      }), 0.18));
    const [x, y, R, a, n, m, k] = [[62, 27, 14, 7, 9, 12, 12], [0, 0, 0, 0, 0, 0, 0], [60, 27, 12, 9, 5, 16, 16], [W - 4, 8, 20, 9, 12, 14, 14]][v];
    return range(k).map((i) => line(curve((t) => {
      const q = R + a * sin(n * t + (i * TAU) / m) * (0.65 + 0.35 * cos(3 * t));
      return [x + cos(t) * q, y + sin(t) * q];
    }, 0, TAU, 360), 0.17));
  }],
  harmonograph: ['Pendulum', 4, ({ v }) => {
    const [a, b, c, d, p] = [[2.01, 3, 3, 2, 0.4], [3, 2.005, 1, 2.99, 1.1], [1.002, 1, 2, 2.004, 0.7], [4.01, 3, 1, 3, 1.7]][v];
    return [line(curve((t) => {
      const e = exp(-0.006 * t);
      return [60 + 11 * e * (sin(a * t + p) + sin(c * t)), 27 + 11 * e * (sin(b * t) + sin(d * t + p))];
    }, 0, 190, 4200), 0.16)];
  }],
  spiro: ['Spiro', 5, ({ v }) => {
    const [R, r, d, T, s] = [[21, 13, 9, 13, 1], [24, 7, 6.4, 7, 1], [22, 15, 15, 15, 0.9], [20, 9, 12, 9, 0.95], [24, 11, 4, 11, 1.1]][v];
    return [line(curve((t) => [60 + s * ((R - r) * cos(t) + d * cos(((R - r) / r) * t)), 27 + s * ((R - r) * sin(t) - d * sin(((R - r) / r) * t))], 0, T * TAU, T * 130), 0.24)];
  }],
  strings: ['Strings', 5, ({ v }) => {
    const net = (a: Pt, o: Pt, b: Pt, n = 26) => range(n + 1).map((i) => seg(mix(a[0], o[0], i / n), mix(a[1], o[1], i / n), mix(o[0], b[0], i / n), mix(o[1], b[1], i / n), 0.18));
    if (v === 1) return [...net([X0, 14], [X0, Y1], [44, Y1]), ...net([42, Y0], [X1, Y0], [X1, 40])];
    if (v === 2) return [...net([60, 2], [60, 27], [84, 27], 16), ...net([60, 2], [60, 27], [36, 27], 16), ...net([60, 52], [60, 27], [84, 27], 16), ...net([60, 52], [60, 27], [36, 27], 16)];
    if (v === 3) return [...net([X0, Y0], [X1, Y0], [X1, Y1], 40)];
    if (v === 4) return range(120).slice(1).map((i) => { const c = ngon(60, 27, 23, 120, PI); return seg(...c[i], ...c[(i * 2) % 120], 0.18); });
    return net([30, Y1], [X1, Y1], [X1, Y0], 34);
  }],
  silk: ['Silk', 5, ({ r, v }) => {
    const b = () => [mix(6, 48, r()), mix(-6, 60, r()), mix(-6, 60, r()), mix(6, 48, r())];
    const p = b();
    const q = b();
    const bez = (c: number[], t: number) => (1 - t) ** 3 * c[0] + 3 * (1 - t) ** 2 * t * c[1] + 3 * (1 - t) * t * t * c[2] + t ** 3 * c[3];
    const n = [44, 30, 60, 22, 36][v];
    return range(n).map((i) => line(curve((t) => {
      const c = p.map((a, k) => mix(a, q[k], i / (n - 1)));
      return [mix(X0, X1, t), bez(c, t) + sin(t * PI * 2 + i * 0.05) * 3];
    }, 0, 1, 90), 0.18));
  }],
  veil: ['Veil', 4, ({ v }) => range(74).map((i) => {
    const t = i / 73;
    if (v === 1) return seg(mix(30, X1, t), Y0, mix(X1, 40, t * t), Y1, 0.18);
    if (v === 2) return seg(60 + 26 * cos(t * TAU), 27 + 23 * sin(t * TAU), 60 + 26 * cos(t * TAU + 2.2), 27 + 23 * sin(t * TAU + 2.2), 0.18);
    if (v === 3) return seg(mix(X0, X1, t), 27 + 14 * sin(t * 7), mix(X0, X1, t) + 7, 27 + 22 * sin(t * 7 + 1.4), 0.18);
    return seg(mix(X0, X1, t), 40 + 9 * sin(t * 5), mix(X0, X1, t) - 6 + 12 * t, 18 + 12 * sin(t * 4 + 2), 0.18);
  })],
  tunnel: ['Tunnel', 5, ({ v }) => {
    const n = 26;
    return range(n).map((i) => {
      const k = pow(0.87, i);
      if (v === 1) return line(spin(rectPts(60 - 23 * k, 27 - 23 * k, 46 * k, 46 * k), i * 0.1, 60, 27), 0.22, true);
      if (v === 2) return line(ngon(60, 27, 25 * k, 3, -PI / 2 + i * 0.09), 0.22, true);
      if (v === 3) return line(ngon(60, 27, 25 * k, 6, i * 0.07), 0.22, true);
      if (v === 4) return line(roundRect(43 - 47 * k, 27 - 31 * k, 94 * k, 62 * k, 6 * k), 0.24, true);
      return line(rectPts(66 - 68 * k, 22 - 24 * k, 90 * k, 58 * k), 0.22, true);
    });
  }],
  labyrinth: ['Coral', 4, ({ r, v }) => {
    const k = [1.5, 1.05, 2.0, 1.5][v];
    const w = range(9).map(() => [r() * TAU, r() * TAU]);
    const f = (x: number, y: number) => w.reduce((s, [a, p]) => s + cos(k * (x * cos(a) + y * sin(a)) + p), 0);
    const l = levels(f, [0], [0.5, 0.7, 0.36, 0.5][v], 220, 144);
    return v === 3 ? l.flatMap((q) => (q.k === 'line' ? only(q.p, (x, y) => hypot(x - 62, y - 27) < 21, 0.5) : [])) : l;
  }],
  quasar: ['Quasar', 4, ({ v }) => {
    const s = [5, 7, 8, 5][v];
    const k = [1.0, 0.85, 0.9, 0.62][v];
    const f = (x: number, y: number) => range(s).reduce((t, i) => t + cos(k * ((x - 60) * cos((i * PI) / s) + (y - 27) * sin((i * PI) / s))), 0);
    return levels(f, v === 3 ? [-0.6, 1.4, 3] : [0.6], 0.24, 220, 144);
  }],
  chladni: ['Resonance', 5, ({ v }) => {
    const [n, m, a] = [[3, 5, 1], [2, 7, 1], [4, 7, -1], [5, 9, 1], [1, 6, -1]][v];
    const f = (x: number, y: number) => {
      const X = ((x - W / 2) / W) * PI;
      const Y = ((y - H / 2) / W) * PI;
      return cos(n * X) * cos(m * Y) + a * cos(m * X) * cos(n * Y);
    };
    return levels(f, [-0.16, 0, 0.16], 0.26, 170, 110);
  }],
  ripple: ['Ripple', 3, ({ v }) => {
    const s = ([[[70, 8], [70, 46]], [[42.8, -8], [42.8, 62]], [[W, 0], [W, 54], [40, 27]]] as Pt[][])[v];
    return levels((x, y) => s.reduce((t, p) => t + sin(hypot(x - p[0], y - p[1]) * 0.95), 0), [0.001], 0.28, 220, 144);
  }],
  lissajous: ['Orbitals', 4, ({ v }) => {
    const [a, b, n] = [[3, 2, 14], [5, 4, 9], [1, 2, 18], [3, 4, 11]][v];
    return range(n).map((i) => line(curve((t) => [60 + 23 * sin(a * t + i * 0.11), 27 + 21 * sin(b * t)], 0, TAU, 260), 0.18, false));
  }],
  slash: ['Slash', 4, ({ r, v }) => {
    if (v === 1) return range(3).map((i) => seg(W - 32 + i * 3, Y0, W - 52 + i * 3, Y1, 0.7));
    if (v === 2) return range(60).map((i) => { const x = 20 + i * 1.6; const l = 4 + r() * 40; const y = r() * (H - l); return seg(x + 8 - y * 0.35, y, x + 8 - (y + l) * 0.35, y + l, 0.28); });
    if (v === 3) return [seg(W - 10, Y0, W - 34, Y1, 0.35)];
    return [0, 1.4, 5, 6.4].map((d, i) => seg(X1 - 26 - d, Y0, X0 + 62 - d - 20, Y1, i % 3 ? 0.9 : 0.25));
  }],
};

const DOTS: Record<string, [string, number, Draw]> = {
  halftone: ['Halftone', 6, ({ v, n }) => {
    const s = v === 4 ? 2.3 : 1.55;
    const out: Prim[] = [];
    for (let j = 0; j * s < H + 4; j++)
      for (let i = 0; i * s < W + 4; i++) {
        const x = X0 + i * s + (j % 2 ? s / 2 : 0);
        const y = Y0 + j * s;
        const t = [
          (x - 26) / 62, 1 - hypot(x - W, y) / 62, 1 - hypot(x - 62, y - 27) / 25, (x / W + (H - y) / H - 0.7) / 1.2, (x - 30) / 58, 0.5 + n(x * 0.045, y * 0.045) * 1.2 - 0.25,
        ][v];
        const q = clamp(t) * s * 0.44;
        if (q > 0.13) out.push(dot(x, y, q));
      }
    return out;
  }],
  sphere: ['Sphere', 4, ({ v }) => {
    const out: Prim[] = [];
    const [cx, cy, R] = [[62, 27, 20], [66, 32, 30], [62, 27, 20], [58, 27, 22]][v];
    if (v === 2) return range(33).flatMap((i) => { const y = cy - R + (i + 0.5) * ((2 * R) / 33); const h = sqrt(R * R - (y - cy) ** 2); const p = curve((t) => [t, y], cx - h, cx + h, 110); return [ribbon(p, (k) => { const X = (p[k][0] - cx) / R; const Y = (y - cy) / R; const Z = sqrt(max(0, 1 - X * X - Y * Y)); return 0.12 + 0.95 * clamp(0.55 + 0.6 * X + 0.45 * Y - 0.45 * Z); })]; });
    const s = 1.25;
    for (let y = cy - R; y <= cy + R; y += s)
      for (let x = cx - R; x <= cx + R; x += s) {
        const X = (x - cx) / R;
        const Y = (y - cy) / R;
        const q = X * X + Y * Y;
        if (q > 1) continue;
        const l = clamp(v === 3 ? 1 - sqrt(1 - q) + 0.05 : 0.62 * (X * 0.7 + Y * 0.6) + 0.5 - 0.35 * sqrt(1 - q));
        if (l * s * 0.6 > 0.13) out.push(dot(x, y, min(l * s * 0.6, 0.6)));
      }
    return out;
  }],
  sunflower: ['Sunflower', 4, ({ v }) => {
    const [x, y, n, s] = [[62, 27, 620, 0.98], [W, H, 1300, 1.35], [62, 27, 460, 1.1], [60, 27, 900, 0.86]][v];
    return range(n).map((i) => {
      const a = i * 2.399963;
      const d = s * sqrt(i);
      const t = i / n;
      return dot(x + cos(a) * d, y + sin(a) * d, v === 2 ? mix(0.6, 0.14, t) : v === 3 ? 0.14 + 0.24 * abs(sin(t * 14)) : mix(0.15, 0.44, t));
    }).filter((d) => d.k === 'dot' && on(d.x, d.y));
  }],
  tide: ['Tide', 4, ({ v }) => {
    const out: Prim[] = [];
    for (let j = 0; j < 26; j++)
      for (let i = 0; i < 74; i++) {
        const z = 1 + j * 0.16;
        const u = (i - 36.5) * 2.7;
        const w = sin(u * 0.11 + j * [0.3, 0.12, 0.42, 0.2][v]) * cos(j * 0.34 + (v === 2 ? u * 0.07 : 0)) * [3.4, 5, 3.4, 6][v];
        const x = W / 2 + u / z ** 0.8;
        const y = [50, 54, 46, 52][v] - (j * 1.9 + w) / z ** 0.45;
        if (on(x, y)) out.push(dot(x, y, max(0.13, 0.42 / z ** 0.75)));
      }
    return out;
  }],
  stars: ['Night sky', 4, ({ r, v }) => {
    const p = near(r, [150, 90, 240, 60][v], 2.2, (x, y) => v !== 2 || y < 40 - x * 0.2 + r() * 20);
    return p.flatMap(([x, y], i) => (i % 17 === 0 ? [poly(starPts(x, y, 1.5, 0.28, 4))] : [dot(x, y, 0.13 + pow(r(), 4) * 0.42)]));
  }],
  galaxy: ['Galaxy', 4, ({ r, v }) => {
    const [cx, cy, arms, tilt, n] = [[60, 27, 2, 0.55, 1500], [62, 24, 4, 0.8, 1500], [W / 2, 27, 3, 0.5, 1900], [66, 27, 2, 1, 1400]][v];
    return range(n).map(() => {
      const d = pow(r(), 0.75) * 34;
      const a = (floor(r() * arms) * TAU) / arms + d * 0.16 + (r() + r() - 1) * (0.25 + 5 / (d + 5));
      const [x, y] = spin([[cos(a) * d, sin(a) * d * tilt]], -0.35, 0, 0)[0];
      return dot(cx + x, cy + y, 0.12 + pow(r(), 5) * 0.3);
    }).filter((d) => d.k === 'dot' && on(d.x, d.y));
  }],
  strange: ['Butterfly', 4, ({ v }) => {
    const [a, b, c, d] = [[-1.4, 1.6, 1.0, 0.7], [1.7, 1.7, 0.6, 1.2], [-1.7, 1.3, -0.1, -1.21], [1.5, -1.8, 1.6, 0.9]][v];
    let [x, y] = [0.1, 0.1];
    const seen = new Set<string>();
    const out: Prim[] = [];
    for (let i = 0; i < 26000 && out.length < 4200; i++) {
      [x, y] = [sin(a * y) + c * cos(a * x), sin(b * x) + d * cos(b * y)];
      const X = 60 + x * 12.5;
      const Y = 27 + y * 12;
      const k = `${round(X * 3.4)},${round(Y * 3.4)}`;
      if (i > 20 && !seen.has(k)) { seen.add(k); out.push(dot(X, Y, 0.115)); }
    }
    return out;
  }],
  dust: ['Dust', 4, ({ r, v }) => range(1500).map(() => {
    const t = pow(r(), 1.9);
    if (v === 1) return dot(mix(X0, X1, r()), Y1 - t * 44, 0.12 + (1 - t) * 0.2 * r());
    if (v === 2) { const a = r() * TAU; const d = 12 + pow(r(), 2.4) * 22; return dot(60 + cos(a) * d, 27 + sin(a) * d, 0.12 + 0.16 * r()); }
    if (v === 3) { const x = mix(X0, X1, r()); return dot(x, 27 + (r() + r() + r() - 1.5) * (5 + 13 * abs(sin(x * 0.05))), 0.12 + 0.15 * r()); }
    return dot(X1 - t * 66, mix(Y0, Y1, r()), 0.12 + (1 - t) * 0.24 * r());
  }).filter((d) => d.k === 'dot' && on(d.x, d.y))],
  grid: ['Dot grid', 4, ({ v }) => {
    const s = [4.28, 3, 6.1, 4.28][v];
    const out: Prim[] = [];
    for (let y = s / 2 + (H % s) / 2 - s; y < Y1; y += s) for (let x = s / 2 + (W % s) / 2 - s; x < X1; x += s) out.push(v === 3 && (round(x / s) + round(y / s)) % 3 === 0 ? ring(x, y, 1, 0.22) : dot(x, y, [0.24, 0.17, 0.42, 0.24][v]));
    return out;
  }],
};

/** Tilings, repeated across the card. */
const SHAPES: Record<string, [string, number, Draw]> = {
  truchet: ['Loops', 5, ({ r, v }) => {
    const s = [7.2, 5.4, 10.8, 7.2, 14.4][v];
    const k = [[0.5], [0.5], [0.3, 0.5, 0.7], [0.4, 0.6], [0.2, 0.35, 0.5, 0.65, 0.8]][v];
    const out: Prim[] = [];
    for (let y = -s; y < Y1; y += s)
      for (let x = -s; x < X1; x += s) {
        const f = r() > 0.5;
        for (const q of k) {
          const w = v === 1 ? 0.8 : 0.28;
          out.push(line(arcPts(f ? x : x + s, y, s * q, f ? 0 : PI / 2, f ? PI / 2 : PI), w), line(arcPts(f ? x + s : x, y + s, s * q, f ? PI : -PI / 2, f ? PI * 1.5 : 0), w));
        }
      }
    return out;
  }],
  tenprint: ['Maze', 4, ({ r, v }) => {
    const s = [4.5, 3, 6.6, 4.5][v];
    const out: Prim[] = [];
    for (let y = Y0; y < Y1; y += s) for (let x = X0; x < X1; x += s) { if (v === 3 && r() > (x - 10) / 60) continue; const f = r() > 0.5; out.push(seg(f ? x : x + s, y, f ? x + s : x, y + s, v === 2 ? 0.9 : 0.42)); }
    return out;
  }],
  hex: ['Honeycomb', 5, ({ r, v }) => {
    const s = [3.6, 2.6, 5.4, 3.6, 3.6][v];
    const out: Prim[] = [];
    for (let j = -1; j * s * 1.5 < Y1 + s; j++)
      for (let i = -1; i * s * 1.732 < X1 + s; i++) {
        const x = i * s * 1.732 + (j % 2 ? s * 0.866 : 0);
        const y = j * s * 1.5;
        const t = v === 3 ? 1 : (x - 22) / 52 + (r() - 0.5) * 0.7;
        if (t < 0.35) continue;
        const p = ngon(x, y, s * 0.88, 6, PI / 6);
        if (v === 4 && r() > 0.72) out.push(poly(p));
        else out.push(line(p, 0.26, true));
      }
    return out;
  }],
  cubes: ['Cubes', 4, ({ r, v }) => {
    const s = [5, 3.6, 7.4, 5][v];
    const out: Prim[] = [];
    for (let j = -1; j * s * 1.5 < Y1 + s; j++)
      for (let i = -1; i * s * 1.732 < X1 + s; i++) {
        const x = i * s * 1.732 + (j % 2 ? s * 0.866 : 0);
        const y = j * s * 1.5;
        if (v !== 3 && (x - 20) / 50 + (r() - 0.5) * 0.8 < 0.35) continue;
        const p = ngon(x, y, s, 6, PI / 6);
        const c: Pt = [x, y];
        out.push(line(p, 0.24, true), seg(...c, ...p[0], 0.24), seg(...c, ...p[2], 0.24), seg(...c, ...p[4], 0.24));
        range(6).forEach((k) => { const t = (k + 0.5) / 6; out.push(seg(mix(c[0], p[0][0], t), mix(c[1], p[0][1], t), mix(p[2][0], p[1][0], t), mix(p[2][1], p[1][1], t) , 0.18)); });
      }
    return out;
  }],
  prism: ['Prism', 5, ({ r, v }) => {
    const s = [7, 4.6, 11, 7, 5.6][v];
    const h = s * 0.866;
    const out: Prim[] = [];
    for (let j = -1; j * h < Y1; j++)
      for (let i = -2; i * (s / 2) < X1 + s; i++) {
        const x = (i * s) / 2;
        const y = j * h;
        const up = (i + j) % 2 === 0;
        const p: Pt[] = up ? [[x, y + h], [x + s, y + h], [x + s / 2, y]] : [[x, y], [x + s, y], [x + s / 2, y + h]];
        const t = clamp((x - 18) / 56);
        if (v === 3) { out.push(line(p, 0.2, true)); if (r() > 0.86) out.push(poly(p)); continue; }
        if (r() < t * 0.62) out.push(poly(p));
        else if (r() < t) out.push(line(p, 0.22, true));
      }
    return out;
  }],
  bauhaus: ['Bauhaus', 5, ({ r, v }) => {
    const s = [10.8, 9, 13.5, 6.75, 10.8][v];
    const out: Prim[] = [];
    const nx = floor(W / s);
    const from = [4, 0, 3, 7, 0][v];
    for (let j = 0; j * s < H - 0.1; j++)
      for (let i = from; i < nx + 1; i++) {
        if (v === 4 && j !== 0 && i !== nx - 1 && i !== nx) continue;
        const x = i * s + (W - nx * s);
        const y = j * s;
        const c = floor(r() * 4);
        const [qx, qy] = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]][c] as Pt;
        const k = floor(r() * 7);
        if (k === 0) out.push(poly([[qx, qy], ...arcPts(qx, qy, s, (c * PI) / 2, (c * PI) / 2 + PI / 2)]));
        else if (k === 1) out.push(disc(x + s / 2, y + s / 2, s / 2));
        else if (k === 2) out.push(poly(rectPts(x, y, s, s), arcPts(x + s / 2, y + s / 2, s * 0.32).slice(0, -1)));
        else if (k === 3) range(4).forEach((q) => out.push(line(arcPts(qx, qy, (s * (q + 1)) / 4, (c * PI) / 2, (c * PI) / 2 + PI / 2), 0.35)));
        else if (k === 4) out.push(poly([[x, y], [x + s, y], [x, y + s]].map(([a, b]) => (c % 2 ? [2 * x + s - a, b] : [a, b])) as Pt[]));
        else if (k === 5) range(5).forEach((q) => out.push(seg(x, y + (s * (q + 0.5)) / 5, x + s, y + (s * (q + 0.5)) / 5, 0.5)));
        else if (k === 6) out.push(poly(rectPts(x, y, s, s / 2)));
      }
    return out;
  }],
  blocks: ['Gallery wall', 4, ({ r, v }) => {
    const out: Prim[] = [];
    const cut = (x: number, y: number, w: number, h: number, d: number) => {
      if (d === 0 || (w < 11 && h < 11) || (d < 4 && r() < 0.08)) {
        if (r() > [0.78, 0.86, 0.7, 1][v]) out.push(poly(rectPts(x + 0.7, y + 0.7, w - 1.4, h - 1.4)));
        return;
      }
      const t = mix(0.3, 0.7, r());
      if (w > h) { out.push(seg(x + w * t, y, x + w * t, y + h, v === 2 ? 1.1 : 0.4)); cut(x, y, w * t, h, d - 1); cut(x + w * t, y, w * (1 - t), h, d - 1); }
      else { out.push(seg(x, y + h * t, x + w, y + h * t, v === 2 ? 1.1 : 0.4)); cut(x, y, w, h * t, d - 1); cut(x, y + h * t, w, h * (1 - t), d - 1); }
    };
    cut(X0, Y0, X1 - X0, Y1 - Y0, [5, 7, 4, 7][v]);
    return out;
  }],
  confetti: ['Confetti', 4, ({ r, v }) => near(r, [54, 90, 34, 70][v], [6.6, 5, 9, 5.6][v]).flatMap(([x, y]) => {
    const a = r() * TAU;
    const s = [1.5, 1.1, 2.4, 1.4][v];
    const k = v === 3 ? 4 : floor(r() * 6);
    if (k === 0) return [ring(x, y, s, 0.35)];
    if (k === 1) return [line(ngon(x, y, s * 1.2, 3, a), 0.35, true)];
    if (k === 2) return [disc(x, y, s * 0.55)];
    if (k === 3) return [line(spin(curve((t) => [x - s * 1.6 + t * s * 3.2, y + sin(t * 9) * s * 0.5], 0, 1, 24), a, x, y), 0.4)];
    if (k === 4) return [line(spin([[x - s, y], [x + s, y]], a, x, y), 0.45)];
    return [line(spin([[x - s, y], [x + s, y]], a, x, y), 0.35), line(spin([[x, y - s], [x, y + s]], a, x, y), 0.35)];
  })],
  terrazzo: ['Terrazzo', 3, ({ r, v }) => near(r, [110, 210, 60][v], [4.4, 3, 6.2][v]).map(([x, y]) => {
    const n = 4 + floor(r() * 4);
    const s = [1.7, 1.05, 2.7][v] * (0.6 + r() * 0.8);
    const t = r() * TAU;
    return poly(range(n).map((i) => { const a = t + (i * TAU) / n + (r() - 0.5) * 0.7; const d = s * (0.6 + r() * 0.6); return [x + cos(a) * d, y + sin(a) * d * 0.8]; }));
  })],
  cells: ['Cells', 5, ({ r, v }) => {
    const pts = near(r, [70, 130, 36, 90, 70][v], [6, 4.4, 9, 5, 6][v]);
    const wide: Pt[] = [...pts, ...range(24).map((i) => [43 + cos(i * 0.262) * 62, 27 + sin(i * 0.262) * 46] as Pt)];
    return pts.flatMap((a) => {
      let cell: Pt[] = rectPts(X0 - 4, Y0 - 4, X1 - X0 + 8, Y1 - Y0 + 8);
      for (const b of wide) {
        if (b === a) continue;
        const [mx, my, dx, dy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1]];
        const side = (p: Pt) => (p[0] - mx) * dx + (p[1] - my) * dy;
        cell = cell.flatMap((p, i) => {
          const q = cell[(i + 1) % cell.length];
          const [s, t] = [side(p), side(q)];
          const x: Pt[] = s * t < 0 ? [[p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]] : [];
          return s <= 0 ? [p, ...x] : x;
        });
        if (!cell.length) return [];
      }
      const k = [0.93, 0.9, 0.93, 0.86, 1][v];
      const p = cell.map(([x, y]) => [a[0] + (x - a[0]) * k, a[1] + (y - a[1]) * k] as Pt);
      return v === 1 || v === 3 ? (v === 3 && a[0] < 34 + r() * 14 ? [] : [poly(p)]) : v === 4 ? [line(p, 0.24, true), dot(a[0], a[1], 0.4)] : [line(p, 0.28, true)];
    });
  }],
  facets: ['Facets', 4, ({ r, v }) => {
    const s = [9, 6, 13, 9][v];
    const nx = Math.ceil((X1 - X0) / s) + 2;
    const ny = Math.ceil((Y1 - Y0) / s) + 2;
    const g = range(ny).map((j) => range(nx).map((i) => [X0 - s / 2 + i * s + (r() - 0.5) * s * 0.75, Y0 - s / 2 + j * s + (r() - 0.5) * s * 0.75] as Pt));
    const out: Prim[] = [];
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const [a, b, c, d] = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]];
        const f = r() > 0.5;
        for (const t of f ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
          out.push(line(t, 0.22, true));
          if (v !== 0 && r() > 0.62) range(6).forEach((k) => { const q = (k + 0.5) / 6; out.push(seg(mix(t[0][0], t[1][0], q), mix(t[0][1], t[1][1], q), mix(t[0][0], t[2][0], q), mix(t[0][1], t[2][1], q), 0.18)); });
        }
      }
    return out;
  }],
  chevron: ['Chevron', 5, ({ v }) => {
    if (v === 1) { const out: Prim[] = []; for (let j = -4; j < 26; j++) for (let i = -2; i < 14; i++) { const x = i * 7.6; const y = j * 3.1; out.push(line([[x, y + 3.8], [x + 3.8, y], [x + 3.8, y + 2.6], [x, y + 6.4]], 0.22, true), line([[x + 3.8, y], [x + 7.6, y + 3.8], [x + 7.6, y + 6.4], [x + 3.8, y + 2.6]], 0.22, true)); } return out; }
    const [s, g, w, from] = [[6, 2.6, 0.35, -8], [0, 0, 0, 0], [21.4, 4.4, 1.5, -24], [43.8, 3, 0.3, -46], [10.7, 5.4, 2.2, -12]][v];
    return range(40).map((i) => line(range(Math.ceil((X1 - X0) / s) + 2).map((k) => [X0 + k * s, from + i * g + (k % 2 ? s * 0.6 : 0)] as Pt), w));
  }],
  weave: ['Weave', 4, ({ v }) => {
    const s = [6, 4, 9, 6][v];
    const out: Prim[] = [];
    for (let j = 0; j * s < Y1 + s; j++)
      for (let i = 0; i * s < X1 + s; i++) {
        const [x, y] = [X0 + i * s, Y0 + j * s];
        const f = (i + j) % 2 === 0;
        if (v === 1) { out.push(poly(f ? [[x, y + s], [x + s, y], [x + s, y + s * 0.45], [x + s * 0.45, y + s]] : rectPts(x + 0.5, y + 0.5, s * 0.35, s * 0.35))); continue; }
        range(v === 3 ? 3 : 5).forEach((k) => { const t = ((k + 0.5) / (v === 3 ? 3 : 5)) * s; out.push(f ? seg(x + 0.4, y + t, x + s - 0.4, y + t, v === 3 ? 0.8 : 0.28) : seg(x + t, y + 0.4, x + t, y + s - 0.4, v === 3 ? 0.8 : 0.28)); });
      }
    return out;
  }],
  lens: ['Lens', 5, ({ v }) => {
    const [cx, cy, R, s] = [[60, 27, 21, 3.4], [60, 27, 21, 3.4], [66, 22, 30, 4.4], [42.8, 27, 25, 3], [60, 27, 21, 2.6]][v];
    const bend = ([x, y]: Pt): Pt => { const d = hypot(x - cx, y - cy); if (d >= R || d < 0.001) return [x, y]; const k = (v === 3 ? pow(d / R, 1.7) : Math.asin(d / R) / (PI / 2) ) * R; const q = v === 3 ? k / d : (sin((d / R) * (PI / 2)) * R) / d; return [cx + (x - cx) * q, cy + (y - cy) * q]; };
    const out: Prim[] = [];
    if (v === 1 || v === 2) {
      for (let j = 0; j * s < Y1 + s; j++) for (let i = 0; i * s < X1 + s; i++) {
        if ((i + j) % 2) continue;
        const [x, y] = [X0 + i * s, Y0 + j * s];
        out.push(poly([...curve((t) => [x + t * s, y], 0, 1, 5), ...curve((t) => [x + s, y + t * s], 0, 1, 5), ...curve((t) => [x + s - t * s, y + s], 0, 1, 5), ...curve((t) => [x, y + s - t * s], 0, 1, 5)].map((p) => bend(p as Pt))));
      }
      return out;
    }
    for (let y = Y0; y <= Y1; y += s) out.push(line(curve((t) => [t, y], X0, X1, 160).map(bend), 0.24));
    if (v !== 4) for (let x = X0; x <= X1; x += s) out.push(line(curve((t) => [x, t], Y0, Y1, 110).map(bend), 0.24));
    return out;
  }],
  pixels: ['Pixels', 5, ({ r, n, v }) => {
    const s = [2.4, 1.5, 4, 2.4, 1.8][v];
    const out: Prim[] = [];
    for (let y = Y0; y < Y1; y += s) for (let x = X0; x < X1; x += s) {
      const t = [(x - 24) / 60, (y - 10) / 44, (x - 30) / 52, 0.5 + n(x * 0.07, y * 0.07), 1 - hypot(x - W, y - H) / 60][v];
      if (r() < pow(clamp(t), 2) * 1.05) out.push(poly(rectPts(x, y, s * 0.86, s * 0.86)));
    }
    return out;
  }],
  plus: ['Plus', 4, ({ r, v }) => {
    const s = [6.1, 4.28, 10.7, 6.1][v];
    const a = [1, 0.7, 2.2, 1][v];
    const out: Prim[] = [];
    for (let y = (H % s) / 2 + s / 2 - s; y < Y1; y += s) for (let x = (W % s) / 2 + s / 2 - s; x < X1; x += s) {
      const t = v === 3 ? clamp((x - 20) / 50) * r() * 1.2 : 0;
      out.push(line(spin([[x - a, y], [x + a, y]], t, x, y), 0.25), line(spin([[x, y - a], [x, y + a]], t, x, y), 0.25));
    }
    return out;
  }],
  hilbert: ['Circuit walk', 3, ({ v }) => {
    const n = [16, 32, 8][v];
    const pts = range(n * n).map((i) => {
      let [x, y, t] = [0, 0, i];
      for (let s = 1; s < n; s *= 2) { const rx = 1 & (t / 2); const ry = 1 & (t ^ rx); if (!ry) { if (rx) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; } x += s * rx; y += s * ry; t = floor(t / 4); }
      return [37 + ((x + 0.5) * 46) / n, 4 + ((y + 0.5) * 46) / n] as Pt;
    });
    return [line(pts, [0.5, 0.28, 1.4][v])];
  }],
  dragon: ['Dragon', 3, ({ v }) => {
    let t: number[] = [];
    const n = [11, 9, 12][v];
    for (let i = 0; i < n; i++) t = [...t, 1, ...t.slice().reverse().map((x) => -x)];
    let [x, y, d] = [0, 0, 0];
    const p: Pt[] = [[0, 0]];
    for (const k of [...t, 0]) { x += [1, 0, -1, 0][d]; y += [0, 1, 0, -1][d]; p.push([x, y]); d = (d + k + 4) % 4; }
    const lo = [min(...p.map((q) => q[0])), min(...p.map((q) => q[1]))];
    const hi = [max(...p.map((q) => q[0])), max(...p.map((q) => q[1]))];
    const s = min(48 / (hi[0] - lo[0]), 46 / (hi[1] - lo[1]));
    const c = (q: Pt): Pt => [W - 5 - (hi[0] - q[0]) * s, 27 + (q[1] - (lo[1] + hi[1]) / 2) * s];
    return [line(p.flatMap((q, i) => (i && i < p.length - 1 ? [[mix(p[i - 1][0], q[0], 0.7), mix(p[i - 1][1], q[1], 0.7)], [mix(q[0], p[i + 1][0], 0.3), mix(q[1], p[i + 1][1], 0.3)]] : [q]) as Pt[]).map(c), [0.32, 0.6, 0.24][v])];
  }],
  triforce: ['Sierpinski', 3, ({ v }) => {
    const out: Prim[] = [];
    const go = (a: Pt, b: Pt, c: Pt, d: number) => {
      if (!d) { out.push(v === 1 ? line([a, b, c], 0.25, true) : poly([a, b, c])); return; }
      const m = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      go(a, m(a, b), m(a, c), d - 1); go(m(a, b), b, m(b, c), d - 1); go(m(a, c), m(b, c), c, d - 1);
    };
    if (v === 2) go([X1, Y0], [X1, 78], [20, Y0], 6);
    else go([60, 5], [84, 47], [36, 47], 5);
    return out;
  }],
  snow: ['Snowflake', 3, ({ v }) => {
    const koch = (p: Pt[]): Pt[] => p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; const [dx, dy] = [(b[0] - a[0]) / 3, (b[1] - a[1]) / 3]; const s: Pt = [a[0] + dx, a[1] + dy]; const e: Pt = [a[0] + dx * 2, a[1] + dy * 2]; return [a, s, [s[0] + dx * 0.5 + dy * 0.866, s[1] + dy * 0.5 - dx * 0.866] as Pt, e]; });
    const flake = (x: number, y: number, r: number, w: number, d = 4) => { let p = ngon(x, y, r, 3, -PI / 2); for (let i = 0; i < d; i++) p = koch(p); return line(p, w, true); };
    if (v === 1) return range(7).map((i) => flake(60, 27, 24 - i * 3.3, 0.24));
    if (v === 2) return [flake(66, 18, 13, 0.3), flake(46, 38, 7, 0.26, 3), flake(76, 42, 5, 0.24, 3), flake(44, 12, 4, 0.22, 2)];
    return [flake(60, 27, 22, 0.35)];
  }],
};

const HERITAGE: Record<string, [string, number, Draw]> = {
  jaali: ['Jaali', 5, ({ v }) => {
    const s = [10.8, 7.2, 14, 10.8, 9][v];
    const out: Prim[] = [];
    for (let y = -s; y < Y1 + s; y += s)
      for (let x = -s; x < X1 + s; x += s) {
        if (v === 3 && x < 34) continue;
        if (v === 4) { out.push(line(starPts(x, y, s * 0.54, s * 0.3, 6), 0.26, true), line(ngon(x + s / 2, y + s / 2, s * 0.26, 6), 0.26, true)); continue; }
        out.push(line(starPts(x, y, s * 0.5, s * 0.383, 8, 0), 0.28, true));
        out.push(line(starPts(x, y, s * 0.27, s * 0.12, 8, 0), 0.22, true));
        range(4).forEach((k) => { const a = (k * PI) / 2 + PI / 4; out.push(seg(x + cos(a) * s * 0.5, y + sin(a) * s * 0.5, x + cos(a) * s * 0.707, y + sin(a) * s * 0.707, 0.28)); });
      }
    return out;
  }],
  khatam: ['Star lattice', 3, ({ v }) => {
    const s = [12.2, 8.6, 18][v];
    const out: Prim[] = [];
    for (let y = -s; y < Y1 + s; y += s) for (let x = -s; x < X1 + s; x += s) {
      const a = spin(rectPts(x - s * 0.36, y - s * 0.36, s * 0.72, s * 0.72), PI / 4, x, y);
      out.push(line(rectPts(x - s * 0.36, y - s * 0.36, s * 0.72, s * 0.72), 0.26, true), line(a, 0.26, true), ring(x, y, s * 0.14, 0.26), line(ngon(x + s / 2, y + s / 2, s * 0.2, 4), 0.26, true));
    }
    return out;
  }],
  seigaiha: ['Seigaiha', 4, ({ v }) => {
    const R = [5.35, 3.6, 8.2, 5.35][v];
    const out: Prim[] = [];
    const rows = Math.ceil((Y1 - Y0) / (R / 2)) + 3;
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < (X1 - X0) / (2 * R) + 2; i++) {
        const x = X0 + i * 2 * R + (j % 2 ? R : 0);
        const y = Y0 + (j * R) / 2 + R / 2;
        if (v === 3 && y < 12 + 26 * abs(sin(x * 0.045 + 0.6))) continue;
        for (const q of [1, 0.74, 0.48, 0.22])
          out.push(...only(arcPts(x, y, R * q, PI, TAU), (px, py) => [[x - R, y + R / 2], [x + R, y + R / 2], [x, y + R]].every(([ax, ay]) => hypot(px - ax, py - ay) > R - 0.01), 0.26));
      }
    return out;
  }],
  asanoha: ['Asanoha', 3, ({ v }) => {
    const s = [9.5, 6.4, 14][v];
    const h = s * 0.866;
    const out: Prim[] = [];
    for (let j = -1; j * h < Y1 + h; j++) for (let i = -2; (i * s) / 2 < X1 + s; i++) {
      const [x, y] = [(i * s) / 2, j * h];
      const up = (i + j) % 2 === 0;
      const p: Pt[] = up ? [[x, y + h], [x + s, y + h], [x + s / 2, y]] : [[x, y], [x + s, y], [x + s / 2, y + h]];
      const c: Pt = [x + s / 2, up ? y + (h * 2) / 3 : y + h / 3];
      out.push(line(p, 0.24, true), ...p.map((q) => seg(...q, ...c, 0.24)));
    }
    return out;
  }],
  fans: ['Deco fans', 4, ({ v }) => {
    const R = [10.7, 7.1, 21.4, 10.7][v];
    const out: Prim[] = [];
    for (let j = 0; j * R < Y1 + R; j++) for (let i = -1; i < (X1 - X0) / (2 * R) + 1; i++) {
      const x = i * 2 * R + (j % 2 ? R : 0);
      const y = j * R + (H % R) / 2;
      const hid = (px: number, py: number) => ![[x - R, y + R], [x + R, y + R]].some(([a, b]) => hypot(px - a, py - b) < R && py > y - 0.001);
      out.push(...only(arcPts(x, y, R, PI, TAU), hid, 0.32), ...only(arcPts(x, y, R * 0.9, PI, TAU), hid, 0.2));
      if (v === 3) out.push(...[0.7, 0.5, 0.3].flatMap((q) => only(arcPts(x, y, R * q, PI, TAU), hid, 0.22)));
      else range(11).forEach((k) => { const a = PI + ((k + 0.5) * PI) / 11; out.push(seg(x + cos(a) * R * 0.18, y + sin(a) * R * 0.18, x + cos(a) * R * 0.82, y + sin(a) * R * 0.82, 0.22)); });
    }
    return out;
  }],
  mandala: ['Mandala', 5, ({ v }) => {
    const [cx, cy, k] = [[60, 27, 1], [W + 1, 27, 1.5], [42.8, 27, 1.05], [W, H, 1.75], [60, 27, 1]][v];
    const n = [16, 20, 12, 24, 8][v];
    const out: Prim[] = [];
    const petal = (a: number, r0: number, r1: number, w: number) => { const f = (s: number) => curve((t) => { const d = mix(r0, r1, t); const b = a + (s * w * sin(PI * pow(t, 0.8))) / 1; return [cx + cos(b) * d * k, cy + sin(b) * d * k]; }, 0, 1, 18); return line([...f(1), ...f(-1).reverse()], 0.24); };
    const layer = (m: number, r0: number, r1: number, w: number, o = 0) => range(m).forEach((i) => out.push(petal(((i + o) * TAU) / m, r0, r1, w)));
    layer(n, 3, 9, PI / n * 0.95); layer(n, 7, 14.5, (PI / n) * 0.9, 0.5); layer(n * 2, 13, 18, (PI / n) * 0.42); layer(n * 2, 17.5, 23, (PI / n) * 0.45, 0.5);
    [2, 2.6, 16.2, 23.6].forEach((q) => out.push(ring(cx, cy, q * k, 0.24)));
    range(n * 2).forEach((i) => { const a = ((i + 0.5) * TAU) / (n * 2); out.push(dot(cx + cos(a) * 15.2 * k, cy + sin(a) * 15.2 * k, 0.36), dot(cx + cos(a) * 21.8 * k * (v === 4 ? 0 : 1), cy + sin(a) * 21.8 * k * (v === 4 ? 0 : 1), 0.3)); });
    return out;
  }],
  lotus: ['Lotus', 4, ({ v }) => {
    const [cx, cy, s] = [[62, 41, 1], [42.8, 40, 0.8], [W - 4, H + 2, 1.7], [62, 38, 0.75]][v];
    const p = (a: number, l: number, w: number): Prim => { const f = (q: number): Pt[] => curve((t) => { const d = l * t; const o = q * w * pow(sin(PI * pow(t, 0.85)), 0.9); return [cx + s * (cos(a) * d - sin(a) * o), cy + s * (sin(a) * d + cos(a) * o)]; }, 0, 1, 24); return line([...f(1), ...f(-1).reverse()], v === 3 ? 0.5 : 0.28); };
    const out: Prim[] = [];
    [0, 0.36, -0.36, 0.72, -0.72, 1.06, -1.06].forEach((a, i) => out.push(p(-PI / 2 + a, 27 - i * 1.3, 4.6)));
    if (v !== 3) [0, 0.36, -0.36, 0.72, -0.72, 1.06, -1.06].forEach((a, i) => out.push(p(-PI / 2 + a, 21 - i * 1.2, 2.6)));
    range(v === 3 ? 0 : 5).forEach((i) => out.push(line(curve((t) => [cx + t, cy + 2.4 * s + i * 1.5 + sin(t * 0.5) * 0.35], -20 * s + i * 3, 20 * s - i * 3, 60), 0.24)));
    return out;
  }],
  peacock: ['Peacock', 4, ({ v }) => {
    const out: Prim[] = [];
    const [cx, cy, n0] = [[W, H, 0], [62, 58, 0], [W / 2, 60, 0], [W, H, 1]][v];
    range(5).forEach((j) => { const d = 17 + j * 12; const n = 5 + j * 3; range(n * 2).forEach((i) => {
      const a = PI + ((i + (j % 2 ? 0.5 : 0)) * PI) / n / 1; const x = cx + cos(a) * d; const y = cy + sin(a) * d;
      if (!on(x, y, 6)) return;
      const e = (r: number, w: number, off: number) => line(range(28).map((k) => { const t = (k * TAU) / 28; const q = r * (1 + 0.32 * cos(t)); const u = cos(t) * q + off; const m = sin(t) * r * 0.8; return [x + cos(a) * u - sin(a) * m, y + sin(a) * u + cos(a) * m] as Pt; }), w, true);
      out.push(e(4.2, 0.24, 0), e(3, 0.24, 0.3), e(1.9, 0.24, 0.6)); if (!n0) out.push(disc(x + cos(a) * 0.9, y + sin(a) * 0.9, 0.85));
      out.push(seg(x - cos(a) * 3, y - sin(a) * 3, x - cos(a) * 9, y - sin(a) * 9, 0.2));
    }); });
    return out;
  }],
  kolam: ['Kolam', 5, ({ v }) => {
    const [s, m, cx, cy] = [[7, 3, 60, 27], [5.4, 4, 60, 27], [8.6, 9, W / 2, 27], [6, 3, 62, 27], [10, 9, W / 2, 27]][v];
    const out: Prim[] = [];
    for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
      if (m < 6 && abs(i) + abs(j) > m) continue;
      const [x, y] = [cx + i * s, cy + j * s];
      if (!on(x, y, s)) continue;
      out.push(dot(x, y, 0.5));
      out.push(line(range(64).map((k) => { const t = (k * TAU) / 64; const d = s * (0.64 + (v === 3 ? 0.13 : 0.09) * cos(4 * t)); return [x + cos(t) * d, y + sin(t) * d] as Pt; }), 0.34, true));
      if (v === 1 || v === 4) out.push(line(ngon(x, y, s * 0.36, 4), 0.26, true));
    }
    return out;
  }],
  flower: ['Flower of life', 4, ({ v }) => {
    const [R, cx, cy, far] = [[6, 60, 27, 19], [4.4, 43, 27, 99], [8, 43, 27, 99], [5, 60, 27, 21]][v];
    const out: Prim[] = [];
    for (let j = -12; j <= 12; j++) for (let i = -14; i <= 14; i++) { const x = cx + (i + j / 2) * R; const y = cy + j * R * 0.866; if (on(x, y, R) && hypot(x - cx, y - cy) < far - R + 0.1) out.push(ring(x, y, R, 0.24)); }
    if (far < 90) out.push(ring(cx, cy, far, 0.3), ring(cx, cy, far + 1.2, 0.3));
    return out;
  }],
  greek: ['Meander', 3, ({ v }) => {
    const s = [1.35, 1.35, 2.1][v];
    const unit: Pt[] = [[0, 5], [0, 0], [5, 0], [5, 4], [2, 4], [2, 2], [3, 2], [3, 3], [4, 3], [4, 1], [1, 1], [1, 5]];
    const strip = (y: number) => line(range(Math.ceil(W / (6 * s)) + 2).flatMap((k) => unit.map(([a, b]) => [X0 + (k * 6 + a) * s, y + b * s] as Pt)), 0.4);
    const rule = (y: number) => seg(X0, y, X1, y, 0.4);
    if (v === 0) return [strip(H - 11), rule(H - 12.6), rule(H - 2.6)];
    if (v === 1) return [strip(4), strip(H - 10.8), rule(2.4), rule(12.4), rule(H - 12.4), rule(H - 2.4)];
    return [strip(H / 2 - 5.4), rule(H / 2 - 7.6), rule(H / 2 + 7.4)];
  }],
};

const NATURE: Record<string, [string, number, Draw]> = {
  peaks: ['Peaks', 5, ({ n, r, v }) => {
    const o = r() * 50;
    const ridge = (y: number, a: number, f: number, s: number): Pt[] => xs(0.4).map((x) => [x, y - a * (abs(n(x * f + s + o, s)) * 1.5 + 0.35 * abs(n(x * f * 3, s + 4)) + 0.1 * abs(n(x * f * 9, s)))]);
    const layers = [[54, 13, 0.05, 1], [48, 18, 0.045, 9], [41, 23, 0.04, 17], [34, 24, 0.036, 26]].slice(0, [4, 3, 4, 2, 4][v]).map(([y, a, f, s]) => ridge(y, a, f, s));
    const lines = hills(layers, 0.35);
    if (v === 1 || v === 4) return lines;
    const face = (px: number, y: number) => { for (let i = 0; i < layers.length; i++) { const k = layers[i][clamp(round((px - X0) / 0.4), 0, layers[i].length - 1)]; if (k && y > k[1] + 0.3) return i; } return 99; };
    return [...lines, ...range(90).flatMap((i) => { const x = X0 + i * 1.1; return only(curve((t) => [x + t * 7, Y0 + t * 60], 0, 1, 200), (a, b) => { const q = face(a, b); if (q === 99) return false; const l = layers[q]; const c = clamp(round((a - X0) / 0.4), 1, l.length - 1); return l[c][1] > l[c - 1][1] && b < l[c][1] + (v === 3 ? 20 : 7); }, 0.18); })];
  }],
  dunes: ['Dunes', 4, ({ n, r, v }) => {
    const o = r() * 70;
    const m = [22, 14, 34, 22][v];
    return hills(range(m).map((i) => xs(0.5).map((x) => [x, 54 - i * (44 / m) - 5.5 * n(x * 0.03 + o + i * 0.05, i * 0.12) - (v === 1 ? 6 : 3) * n(x * 0.012, i * 0.3 + o)] as Pt)), v === 3 ? 0.42 : 0.24);
  }],
  wood: ['Woodgrain', 3, ({ n, r, v }) => {
    const o = r() * 40;
    const k = ([[62, 24], [20, 40], [70, 14]] as Pt[])[v];
    const f = (x: number, y: number) => { const d = ((x - k[0]) / 17) ** 2 + ((y - k[1]) / 5.5) ** 2; return (y - k[1]) * (1 - 0.8 * exp(-d)) + 3.4 * n(x * 0.018 + o, y * 0.05) + 0.7 * n(x * 0.06, y * 0.3); };
    return [...levels(f, range(60).map((i) => -44 + i * 1.45 + 0.4), 0.24, 150, 110)];
  }],
  sprig: ['Sprig', 5, ({ r, v }) => {
    const out: Prim[] = [];
    const leaf = (x: number, y: number, a: number, l: number, w: number, solid: boolean) => { const f = (q: number): Pt[] => curve((t) => [x + cos(a) * l * t - sin(a) * q * w * sin(PI * pow(t, 0.8)), y + sin(a) * l * t + cos(a) * q * w * sin(PI * pow(t, 0.8))], 0, 1, 14); const p = [...f(1), ...f(-1).reverse()]; if (solid) out.push(poly(p)); else out.push(line(p, 0.24), seg(x, y, x + cos(a) * l * 0.8, y + sin(a) * l * 0.8, 0.18)); };
    const stem = (x: number, y: number, a: number, len: number, bend: number, n: number, s: number, solid: boolean) => { const p: Pt[] = [[x, y]]; for (let i = 0; i < 60; i++) { a += bend / 60; x += (cos(a) * len) / 60; y += (sin(a) * len) / 60; p.push([x, y]); } out.push(line(p, 0.3)); range(n).forEach((i) => { const t = 0.2 + (0.8 * i) / n; const [px, py] = p[floor(t * 60)]; const [qx, qy] = p[min(60, floor(t * 60) + 1)]; const d = atan2(qy - py, qx - px); const l = s * (1.15 - t * 0.6); leaf(px, py, d + (i % 2 ? 0.85 : -0.85), l, l * 0.24, solid); }); const [ex, ey] = p[60]; leaf(ex, ey, a, s * 0.6, s * 0.14, solid); };
    if (v === 0) stem(60, 58, -PI / 2 + 0.1, 52, 0.35, 13, 10, false);
    if (v === 1) { stem(X1, 50, PI + 0.25, 46, 0.7, 14, 9, true); }
    if (v === 2) range(5).forEach((i) => stem(50 + i * 8, 58, -PI / 2 + (i - 2) * 0.12, 26 + 14 * r(), (i - 2) * 0.3, 9, 6, i % 2 === 0));
    if (v === 3) { stem(X1 + 2, 6, PI - 0.3, 40, -0.6, 12, 8.5, false); stem(X1 + 2, 14, PI - 0.65, 40, -0.4, 12, 8, true); }
    if (v === 4) { stem(42.8, 50, -0.12, 38, -1.1, 13, 6.4, true); stem(42.8, 50, PI + 0.12, 38, 1.1, 13, 6.4, true); }
    return out;
  }],
  fern: ['Fern', 3, ({ v }) => {
    const out: Prim[] = [];
    const go = (x: number, y: number, a: number, l: number, d: number) => { const n = [6, 11, 15][d]; for (let i = 0; i < n; i++) { const s = l * 0.12 * (1 - i / n / 1.4); const nx = x + cos(a) * s; const ny = y + sin(a) * s; out.push(seg(x, y, nx, ny, d === 2 ? 0.3 : 0.2)); [x, y] = [nx, ny]; a += [0.03, -0.05, 0.02][v]; if (d && i > 0) { go(x, y, a + 1.0, l * 0.36 * (1 - i / n), d - 1); go(x, y, a - 1.0, l * 0.36 * (1 - i / n), d - 1); } } };
    if (v === 1) { go(X1, 56, PI + 0.75, 62, 2); } else if (v === 2) { go(50, 58, -PI / 2 - 0.15, 42, 2); go(72, 58, -PI / 2 + 0.05, 52, 2); } else go(56, 56, -PI / 2 + 0.05, 54, 2);
    return out;
  }],
  tree: ['Bare tree', 4, ({ r, v }) => {
    const out: Prim[] = [];
    const go = (x: number, y: number, a: number, l: number, d: number) => { if (!d) return; const nx = x + cos(a) * l; const ny = y + sin(a) * l; out.push(seg(x, y, nx, ny, 0.14 + d * d * 0.014)); const k = v === 2 ? 0.4 : 0.3 + r() * 0.3; go(nx, ny, a - k, l * (0.72 + r() * 0.12), d - 1); go(nx, ny, a + k, l * (0.72 + r() * 0.12), d - 1); if (v === 1 && r() > 0.6) go(nx, ny, a, l * 0.7, d - 1); };
    if (v === 3) { go(X1, 27, PI, 14, 9); } else go(60, 54, -PI / 2, [11.5, 10, 12, 0][v], v === 1 ? 8 : 9);
    return out;
  }],
  rain: ['Rain', 3, ({ r, v }) => near(r, [190, 110, 260][v], [2.6, 4, 2][v]).map(([x, y]) => { const l = [3, 6, 1.6][v] * (0.5 + r()); return seg(x, y, x - l * 0.3, y + l, 0.22); })],
  petals: ['Bloom', 4, ({ v }) => {
    const [cx, cy, n, R] = [[62, 27, 9, 22], [W, H + 2, 14, 46], [62, 27, 5, 22], [42.8, 27, 24, 24]][v];
    return range(n).flatMap((i) => { const a = (i * TAU) / n - PI / 2; return range(v === 3 ? 1 : 6).map((k) => { const s = 1 - k * 0.15; const w = sin(PI / n) * R * (v === 3 ? 1.6 : 1.05) * s; return line(curve((t) => { const u = R * s * 0.5 * (1 - cos(t)); const o = w * 0.62 * sin(t) * (0.6 + 0.4 * (1 - cos(t)) / 2); return [cx + cos(a) * (u + 1) - sin(a) * o, cy + sin(a) * (u + 1) + cos(a) * o]; }, 0, TAU, 60), 0.22); }); });
  }],
  shell: ['Nautilus', 3, ({ v }) => {
    const g = (t: number, k: number): Pt => [[60, 30, 1], [66, 32, 1.5], [60, 30, 1]][v].slice(0, 2).map((c, i) => c + (v === 1 ? 1.5 : 1) * k * 0.56 * exp(0.185 * t) * (i ? sin(t) : cos(t))) as Pt;
    const T = 6.4 * PI;
    return [line(curve((t) => g(t, 1), 0, T, 300), 0.34), ...range(v === 2 ? 60 : 30).map((i) => { const t = T - (i * T) / (v === 2 ? 66 : 34); return line(curve((s) => { const p = g(t - s * 0.5, 1); const q = g(t - TAU - s * 0.5, 1); return [mix(p[0], q[0], s), mix(p[1], q[1], s)]; }, 0, 1, 10), 0.22); })];
  }],
  swell: ['Highway', 3, ({ v }) => {
    const out: Prim[] = [];
    range([20, 14, 28][v]).forEach((i) => { const s = i * [1.25, 1.8, 0.9][v]; out.push(line(curve((t) => { const R = 25 - s * 0.95; if (R < 0) return [62, 22]; return t < 0 ? [62 - 25 + s + t * 60, 22 + R * 0 + 34 * pow(-t, 0.7) + s * 0.2] : [62 - cos(t * PI * 1.25) * R, 24 - sin(t * PI * 1.25) * R * 0.86]; }, -1, 1, 120).filter(([x]) => x > X0 - 4), 0.24)); });
    return out;
  }],
};

const SPACE: Record<string, [string, number, Draw]> = {
  moons: ['Moon phases', 4, ({ v }) => {
    const n = [7, 7, 5, 9][v];
    const R = [3.6, 2.4, 5.4, 2.2][v];
    return range(n).flatMap((i) => {
      const t = (i - (n - 1) / 2) / ((n - 1) / 2);
      const [x, y] = v === 1 ? [70 + cos((t * PI) / 2 + PI) * 14 + 8, 27 + t * 21] : v === 3 ? [43 + t * 34, 46 - 34 * (1 - t * t) + 4] : [43 + t * (v === 2 ? 30 : 33), v === 2 ? 27 : 14];
      const k = cos(t * PI); // −1 new … 1 full
      const s = t < 0 ? 1 : -1;
      const lit = [...curve((a) => [x + s * cos(a) * R, y + sin(a) * R], -PI / 2, PI / 2, 24), ...curve((a) => [x - s * cos(a) * R * k, y + sin(a) * R], PI / 2, -PI / 2, 24)] as Pt[];
      return [ring(x, y, R, 0.2), ...(k > -0.98 ? [poly(lit)] : [])];
    });
  }],
  orbits: ['Orbits', 5, ({ r, v }) => {
    const [cx, cy, k] = [[62, 27, 0.4], [W, 27, 1], [42.8, 27, 0.55], [62, 27, 1], [X1, Y0, 1]][v];
    const out: Prim[] = [disc(cx, cy, v === 1 || v === 4 ? 5 : 2)];
    range([6, 7, 7, 5, 8][v]).forEach((i) => { const R = (v === 1 || v === 4 ? 11 : 6) + i * [4.6, 6.4, 6, 4.2, 6.6][v]; const a = v === 1 ? PI * 0.7 + r() * PI * 0.6 : v === 4 ? PI * 0.55 + r() * PI * 0.4 : r() * TAU; const p = arcPts(cx, cy, R, 0, TAU, R * k); const s = v === 0 || v === 2 ? -0.35 : 0; out.push(line(spin(p, s, cx, cy), 0.2)); const [x, y] = spin([[cx + cos(a) * R, cy + sin(a) * R * k]], s, cx, cy)[0]; out.push(disc(x, y, 0.6 + r() * 1.1)); });
    return out;
  }],
  eclipse: ['Eclipse', 5, ({ v }) => {
    const [x, y, R] = [[62, 27, 17], [62, 27, 17], [W - 6, 10, 26], [42.8, 27, 20], [62, 27, 15]][v];
    const crescent = (d: number) => { const a0 = Math.acos(d / 2 / R); return poly([...arcPts(x, y, R, a0, TAU - a0), ...arcPts(x + d, y, R, PI + a0, PI - a0)]); };
    if (v === 0) return [crescent(5)];
    if (v === 1) return [ring(x, y, R, 0.9), ...range(90).map((i) => { const a = (i * TAU) / 90; const l = 1.4 + 4 * abs(sin(i * 2.4)) ** 3; return seg(x + cos(a) * (R + 1.1), y + sin(a) * (R + 1.1), x + cos(a) * (R + 1.1 + l), y + sin(a) * (R + 1.1 + l), 0.22); })];
    if (v === 2) return [disc(x, y, R)];
    if (v === 3) return [ring(x, y, R, 0.35)];
    return [disc(x - 5, y, R * 0.98), ring(x + 8, y, R, 0.35)];
  }],
  sunset: ['Sunset', 5, ({ v }) => {
    const [x, y, R] = [[62, 30, 18], [62, 34, 18], [42.8, 40, 24], [62, 27, 19], [W - 2, 27, 26]][v];
    const slice = (a: number, b: number) => slab(x, y, R, a, b);
    if (v === 1) return [...range(30).map((i) => { const q = y - R + 0.5 + i * 0.62; return seg(x - sqrt(max(0, R * R - (q - y) ** 2)), q, x + sqrt(max(0, R * R - (q - y) ** 2)), q, 0.24); }), ...range(9).map((i) => { const h = (R + 6) * (1 - i * 0.1); return seg(x - h, y + 1.8 + i * 1.7, x + h, y + 1.8 + i * 1.7, 0.24); })];
    const out: Prim[] = [];
    let q = y - R;
    range(9).forEach((i) => { const h = (R * 2 * (9 - i)) / 45 + 0; const g = 0.35 + i * 0.28; const e = i ? q + h * 0.86 - g * 0.5 : y - R * 0.2; if (e - q > 0.2 && q < y + R) out.push(slice(q, min(e, y + R))); q = max(e, q) + g; });
    return out;
  }],
  globe: ['Globe', 5, ({ v }) => {
    const [x, y, R, tilt, n] = [[62, 27, 20, 0.4, 12], [W - 2, 30, 32, 0.45, 18], [62, 27, 20, 1.1, 16], [42.8, 62, 42, 0.5, 26], [62, 27, 20, 0, 12]][v];
    const p = (la: number, lo: number): [number, number, number] => { const X = cos(la) * sin(lo); const Y = sin(la); const Z = cos(la) * cos(lo); return [x + X * R, y - (Y * cos(tilt) - Z * sin(tilt)) * R, Y * sin(tilt) + Z * cos(tilt)]; };
    const vis = (f: (t: number) => [number, number, number], a: number, b: number) => { const out: Prim[] = []; let run: Pt[] = []; range(121).forEach((i) => { const q = f(a + ((b - a) * i) / 120); if (q[2] > 0) run.push([q[0], q[1]]); else { if (run.length > 1) out.push(line(run, 0.22)); run = []; } }); if (run.length > 1) out.push(line(run, 0.22)); return out; };
    return [ring(x, y, R, 0.35), ...range(n * 2).flatMap((i) => vis((t) => p(t, (i * PI) / n + 0.2), -PI / 2, PI / 2)), ...range(n - 1).flatMap((i) => vis((t) => p(-PI / 2 + ((i + 1) * PI) / n, t), 0, TAU))];
  }],
  planet: ['Saturn', 4, ({ v }) => {
    const [x, y, R] = [[62, 27, 11], [62, 27, 11], [70, 14, 16], [60, 27, 13]][v];
    const a = -0.42;
    const rings = (v === 1 ? [1.5, 1.7, 1.9, 2.1] : [1.5, 1.58, 1.66, 1.74, 1.9, 1.98, 2.06]).flatMap((k) => only(spin(arcPts(x, y, R * k, 0, TAU, R * k * 0.26), a, x, y), (px, py) => { const [, q] = spin([[px, py]], -a, x, y)[0]; return q > y || hypot(px - x, py - y) > R + 0.3; }, 0.26));
    const hide = (px: number, py: number) => { const [u, q] = spin([[px, py]], -a, x, y)[0]; const d = hypot((u - x) / 1, (q - y) / 0.26) / R; return !(q > y && d > 1.44 && d < 2.12); };
    return [...rings, ...only(arcPts(x, y, R), hide, 0.35), ...range(v === 3 ? 24 : 15).flatMap((i) => { const q = -1 + ((i + 0.5) * 2) / (v === 3 ? 24 : 15); const h = sqrt(1 - q * q) * R; return only(spin(curve((t) => [x + t, y + q * R], v === 3 ? -h : h * (0.1 + 0.3 * sin(i * 1.7)), h, 40), a, x, y), hide, 0.22); })];
  }],
  comet: ['Comet', 3, ({ r, v }) => { const [x, y, a] = [[66, 16, PI * 0.82], [74, 40, PI * 1.12], [70, 27, PI]][v]; return [disc(x, y, 2.2), ...range(46).map((i) => { const o = ((i - 22.5) / 22.5) * 2; const l = (34 + 26 * r()) * (1 - abs(o) * 0.33); const q = a + o * 0.03; return seg(x + cos(a + PI / 2) * o + cos(a) * 3, y + sin(a + PI / 2) * o + sin(a) * 3, x + cos(a + PI / 2) * o * 2.4 + cos(q) * l, y + sin(a + PI / 2) * o * 2.4 + sin(q) * l, 0.17); })]; }],
};

const TECH: Record<string, [string, number, Draw]> = {
  circuit: ['Circuit', 5, ({ r, v }) => {
    const g = [2.2, 1.7, 3, 2.2, 2.2][v];
    const used = new Set<string>();
    const free = (i: number, j: number) => !used.has(`${i},${j}`);
    const out: Prim[] = [];
    const [nx, ny] = [floor((X1 - X0) / g), floor((Y1 - Y0) / g)];
    range([90, 150, 50, 120, 90][v]).forEach(() => {
      let i = v === 3 ? nx - floor(pow(r(), 2) * nx * 0.7) : floor(r() * nx);
      let j = floor(r() * ny);
      if (v === 0 && i < nx * 0.3 + r() * nx * 0.2) return;
      if (!free(i, j)) return;
      let d = floor(r() * 4) * 2;
      const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
      const p: Pt[] = [[i, j]];
      used.add(`${i},${j}`);
      range(4 + floor(r() * 14)).forEach(() => { if (r() < 0.22) d = (d + (r() > 0.5 ? 1 : 7)) % 8; const [a, b] = [i + D[d][0], j + D[d][1]]; if (a < 0 || b < 0 || a > nx || b > ny || !free(a, b)) return; [i, j] = [a, b]; used.add(`${i},${j}`); p.push([i, j]); });
      if (p.length < 3) return;
      const q = p.map(([a, b]) => [X0 + a * g, Y0 + b * g] as Pt);
      const e = q[q.length - 1];
      const R = g * 0.3;
      const stop = (a: Pt, b: Pt): Pt => { const l = hypot(a[0] - b[0], a[1] - b[1]); return [b[0] + ((a[0] - b[0]) * R) / l, b[1] + ((a[1] - b[1]) * R) / l]; };
      out.push(line([stop(q[1], q[0]), ...q.slice(1, -1), stop(q[q.length - 2], e)], v === 2 ? 0.7 : 0.28), ring(q[0][0], q[0][1], R, 0.24), v === 4 ? disc(e[0], e[1], R) : ring(e[0], e[1], R, 0.24));
    });
    return out;
  }],
  labyrinths: ['Labyrinth', 4, ({ r, v }) => {
    const s = [3.6, 2.7, 5.4, 3.6][v];
    const nx = floor((v === 3 ? 44 : W) / s) + 1;
    const ny = floor(H / s) + 1;
    const ox = v === 3 ? W - nx * s + 2 : (W - nx * s) / 2;
    const oy = (H - ny * s) / 2;
    const seen = new Set([0]);
    const open = new Set<string>();
    const st = [0];
    while (st.length) { const c = st[st.length - 1]; const [i, j] = [c % nx, floor(c / nx)]; const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < nx && b < ny && !seen.has(b * nx + a)); if (!o.length) { st.pop(); continue; } const [a, b] = pick(r, o); const q = b * nx + a; open.add(`${min(c, q)}-${max(c, q)}`); seen.add(q); st.push(q); }
    const out: Prim[] = [];
    const w = [0.45, 0.36, 0.9, 0.45][v];
    for (let j = 0; j <= ny; j++) { let from = -1; for (let i = 0; i <= nx; i++) { const wall = i < nx && (j === 0 || j === ny || !open.has(`${(j - 1) * nx + i}-${j * nx + i}`)); if (wall && from < 0) from = i; if (!wall && from >= 0) { out.push(seg(ox + from * s, oy + j * s, ox + i * s, oy + j * s, w)); from = -1; } } }
    for (let i = 0; i <= nx; i++) { let from = -1; for (let j = 0; j <= ny; j++) { const wall = j < ny && (i === 0 || i === nx || !open.has(`${j * nx + i - 1}-${j * nx + i}`)); if (wall && from < 0) from = j; if (!wall && from >= 0) { out.push(seg(ox + i * s, oy + from * s, ox + i * s, oy + j * s, w)); from = -1; } } }
    return out;
  }],
  synth: ['Synthwave', 4, ({ v }) => {
    const y = [30, 34, 27, 30][v];
    const cx = [42.8, 60, 62, 60][v];
    const out: Prim[] = [seg(X0, y, X1, y, 0.35)];
    range(15).forEach((i) => { const q = y + 0.9 * pow(1.28, i) - 0.9; if (q < Y1 + 1) out.push(seg(X0, q, X1, q, 0.24)); });
    range(61).forEach((i) => out.push(...only(curve((t) => [cx + (i - 30) * mix(3.4, 13, t), mix(y, Y1 + 1, t)], 0, 1, 30), (x) => x > X0 - 1 && x < X1 + 1, 0.24)));
    if (v === 1 || v === 3) { const R = 17; let q = y - R; range(8).forEach((i) => { const e = min(y - 0.4, i ? q + 2.4 - i * 0.2 : y - 9); const f = (t: number) => sqrt(max(0, R * R - (t - y) ** 2)); if (v === 3) out.push(...range(60).map((k) => y - R + 0.4 + k * 0.6).filter((k) => k >= q && k <= e).map((k) => seg(cx - f(k), k, cx + f(k), k, 0.22))); else if (e > q) out.push(slab(cx, y, R, q, e)); q = e + 0.35 + i * 0.08; }); }
    return out;
  }],
  terrain: ['Wireframe', 4, ({ n, r, v }) => {
    const o = r() * 80;
    const m = [30, 22, 40, 30][v];
    const pt = (i: number, j: number): Pt => { const z = 1 + j * 0.085; const u = (i - 32) * 3.6; const h = pow(abs(n(u * 0.028 + o, j * 0.1)), 1.1) * [18, 26, 14, 18][v] * (v === 3 ? min(1, abs(u) / 38) : 1); return [W / 2 + u / z, 58 - (j * 2.4) / pow(z, 0.55) - h / z]; };
    const rows = range(m).map((j) => range(65).map((i) => pt(i, j)));
    // Draw nearest first; anything under the skyline so far is hidden.
    const sky = new Float64Array(1200).fill(99);
    const at = (x: number) => clamp(round((x + 20) * 9), 0, 1199);
    const out: Prim[] = [];
    const put = (a: Pt, b: Pt) => out.push(...only(curve((t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], 0, 1, 8), (x, y) => y < sky[at(x)] + 0.02, 0.2));
    rows.forEach((row, j) => { row.forEach((p, i) => { if (i < 64) put(p, row[i + 1]); if (j < m - 1) put(p, rows[j + 1][i]); }); row.forEach((p, i) => { if (i < 64) curve((t) => [mix(p[0], row[i + 1][0], t), mix(p[1], row[i + 1][1], t)], 0, 1, 30).forEach(([x, y]) => { sky[at(x)] = min(sky[at(x)], y); }); }); });
    return out;
  }],
  torus: ['Torus', 4, ({ v }) => {
    const [R, q, a, b, n] = [[14, 7, 1.0, 0.3, 40], [15, 5, 1.2, -0.4, 56], [11, 10, 0.8, 0.5, 44], [14, 7, 0.2, 0, 44]][v];
    const p = (t: number, s: number): Pt => { const X = (R + q * cos(s)) * cos(t); const Y = (R + q * cos(s)) * sin(t); const Z = q * sin(s); const y1 = Y * cos(a) - Z * sin(a); return [61 + X * cos(b) - y1 * sin(b), 27 + X * sin(b) + y1 * cos(b)]; };
    return [...range(n).map((i) => line(range(40).map((k) => p((i * TAU) / n, (k * TAU) / 40)), 0.18, true)), ...(v === 1 ? [] : range(10).map((i) => line(range(90).map((k) => p((k * TAU) / 90, (i * TAU) / 10)), 0.18, true)))];
  }],
  skyline: ['Skyline', 5, ({ r, v }) => {
    const out: Prim[] = [];
    if (v === 2) { const p: Pt[] = [[X0, 44]]; let x = X0; while (x < X1) { const w = 3 + r() * 6; const h = 8 + pow(r(), 1.5) * 24; p.push([x, 50 - h], [x + w, 50 - h]); x += w; } return [line(p, 0.35)]; }
    let x = [30, X0, 0, X0, 30][v];
    while (x < X1) {
      const w = 3.4 + r() * 5;
      const h = 9 + pow(r(), 1.4) * (v === 3 ? 16 : 32);
      const y = Y1 - h;
      if (v === 1) out.push(poly(rectPts(x, y, w - 0.7, h + 1)));
      else {
        out.push(line([[x, Y1], [x, y], [x + w - 0.8, y], [x + w - 0.8, Y1]], 0.3));
        if (r() > 0.7) out.push(seg(x + w / 2 - 0.4, y, x + w / 2 - 0.4, y - 3 - r() * 3, 0.24));
        const c = max(2, floor((w - 1.4) / 1.3));
        for (let j = 0; y + 1.6 + j * 1.9 < H - 1; j++) range(c).forEach((i) => { if (r() > (v === 4 ? 0.62 : 0.3)) out.push(poly(rectPts(x + 0.7 + (i * (w - 2.2)) / c, y + 1.3 + j * 1.9, 0.62, 0.95))); });
      }
      x += w;
    }
    return out;
  }],
  streets: ['City map', 4, ({ r, v }) => {
    const out: Prim[] = [];
    const a = [0.3, -0.18, 0.5, 0.12][v];
    const river = (x: number, y: number) => abs(y - (30 + 13 * sin(x * 0.05 + v))) > (v === 1 ? 0 : 3.4);
    const road = (x1: number, y1: number, x2: number, y2: number, w: number) => { const [p, q] = spin([[x1, y1], [x2, y2]], a, 43, 27); out.push(...only(curve((t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)], 0, 1, 120), (x, y) => on(x, y, 1) && (w > 0.5 || river(x, y)), w)); };
    const cut = (x: number, y: number, w: number, h: number, d: number) => { if (!d || (w < 5 && h < 5)) return; const t = mix(0.32, 0.68, r()); const s = d > 5 ? 0.7 : d > 3 ? 0.32 : 0.18; if (w > h) { road(x + w * t, y, x + w * t, y + h, s); cut(x, y, w * t, h, d - 1); cut(x + w * t, y, w * (1 - t), h, d - 1); } else { road(x, y + h * t, x + w, y + h * t, s); cut(x, y, w, h * t, d - 1); cut(x, y + h * t, w, h * (1 - t), d - 1); } };
    cut(-20, -30, 126, 114, [8, 9, 7, 9][v]);
    if (v !== 1) [-3.4, 3.4].forEach((o) => out.push(line(xs(1).map((x) => [x, 30 + 13 * sin(x * 0.05 + v) + o] as Pt), 0.3)));
    return out;
  }],
  metro: ['Metro', 4, ({ r, v }) => {
    const out: Prim[] = [];
    range([5, 4, 7, 5][v]).forEach((k) => {
      let [x, y] = [X0, 6 + k * [10, 13, 7.4, 10][v]];
      const p: Pt[] = [[x, y]];
      while (x < X1) { const l = 7 + r() * 12; x += l; p.push([x, y]); const d = (r() > 0.5 ? 1 : -1) * (3 + r() * 9); const t = clamp(y + d, 4, 50); const q = abs(t - y); x += q; y = t; p.push([x, y]); }
      out.push(line(p, v === 1 ? 1.4 : 0.8));
      p.forEach(([a, b], i) => { if (i % 2 && r() > 0.3 && v !== 3) out.push({ ...disc(a, b, 1.35) }, { ...(disc(a, b, 0.7) as Extract<Prim, { k: 'shape' }>), tone: 'base' }); });
    });
    return out;
  }],
  helix: ['Helix', 4, ({ v }) => {
    const out: Prim[] = [];
    const [n, A, k] = [[60, 9, 0.17], [40, 13, 0.11], [80, 6, 0.24], [60, 9, 0.17]][v];
    range(n).forEach((i) => { const x = X0 + ((X1 - X0) * i) / (n - 1); const s = sin(x * k); const c = cos(x * k); const y = v === 3 ? 27 : 27; out.push(dot(x, y + s * A, 0.32 + 0.24 * c), dot(x, y - s * A, 0.32 - 0.24 * c)); if (v !== 2) out.push(seg(x, y + s * A * 0.9, x, y - s * A * 0.9, 0.18)); });
    return v === 3 ? out.map((p) => (p.k === 'dot' ? (() => { const [q] = spin([[p.x, p.y]], -0.5, 60, 27); return { ...p, x: q[0], y: q[1] }; })() : p.k === 'line' ? { ...p, p: spin(p.p, -0.5, 60, 27) } : p)) : out;
  }],
  glitch: ['Glitch', 4, ({ r, v }) => range([46, 90, 24, 60][v]).map(() => { const y = v === 3 ? 27 + (r() + r() - 1) * 16 : mix(Y0, Y1, r()); const l = pow(r(), 2) * 40 + 2; const x = v === 1 ? mix(X0, X1, r()) : X1 - pow(r(), 1.4) * 52; return poly(rectPts(x, y, l, [0.7, 0.35, 1.9, 0.5][v] * (0.5 + r()))); })],
  blueprint: ['Blueprint', 3, ({ v }) => {
    const out: Prim[] = [];
    if (v !== 1) { for (let x = 2.8; x < X1; x += 5) out.push(seg(x, Y0, x, Y1, 0.12)); for (let y = 2; y < Y1; y += 5) out.push(seg(X0, y, X1, y, 0.12)); }
    const c = (x: number, y: number, R: number) => out.push(ring(x, y, R, 0.3), line([[x - R - 2, y], [x - 1, y]], 0.18), line([[x + 1, y], [x + R + 2, y]], 0.18), line([[x, y - R - 2], [x, y - 1]], 0.18), line([[x, y + 1], [x, y + R + 2]], 0.18), seg(x - 0.6, y, x + 0.6, y, 0.18), seg(x, y - 0.6, x, y + 0.6, 0.18));
    c(62, 27, 16); c(62, 27, 9);
    range(6).forEach((i) => out.push(ring(62 + cos((i * PI) / 3) * 12.5, 27 + sin((i * PI) / 3) * 12.5, 1.6, 0.26)));
    if (v === 2) out.push(seg(46, 48, 78, 48, 0.2), seg(46, 46.6, 46, 49.4, 0.2), seg(78, 46.6, 78, 49.4, 0.2));
    return out;
  }],
  dial: ['Dial', 5, ({ v }) => {
    const [x, y, R] = [[62, 27, 21], [W, H, 40], [62, 27, 21], [42.8, 27, 24.5], [62, 27, 21]][v];
    const n = [120, 180, 60, 120, 72][v];
    const out = range(n).map((i) => { const a = (i * TAU) / n; const l = i % (n / 12) === 0 ? 4 : i % (n / 60 || 1) === 0 || n < 90 ? 2.4 : 1.3; return seg(x + cos(a) * R, y + sin(a) * R, x + cos(a) * (R - l), y + sin(a) * (R - l), i % (n / 12) === 0 ? 0.5 : 0.22); });
    if (v === 0) out.push(seg(x, y, x + 9, y - 11, 0.5), seg(x, y, x - 8, y - 3, 0.7), disc(x, y, 0.9));
    if (v === 2) out.push(poly(starPts(x, y, 15, 3, 4)), ring(x, y, 16.4, 0.24));
    if (v === 4) out.push(...range(5).map((i) => line(arcPts(x, y, 15 - i * 2.6, PI * 0.8, PI * (1.1 + ((i * 7) % 5) * 0.27)), 0.9)));
    return out;
  }],
  ruler: ['Ruler', 3, ({ v }) => {
    // True millimetres: the card doubles as a ruler.
    const out: Prim[] = [];
    const t = (i: number) => (i % 10 === 0 ? 4.2 : i % 5 === 0 ? 3 : 1.8);
    if (v !== 2) range(81).forEach((i) => out.push(seg(2.8 + i, H + 1, 2.8 + i, H - t(i), i % 10 ? 0.18 : 0.3)));
    if (v === 1) range(81).forEach((i) => out.push(seg(2.8 + i, -1, 2.8 + i, t(i), i % 10 ? 0.18 : 0.3)));
    if (v === 2) { range(51).forEach((i) => out.push(seg(W + 1, 2 + i, W - t(i), 2 + i, i % 10 ? 0.18 : 0.3))); range(81).forEach((i) => out.push(seg(2.8 + i, -1, 2.8 + i, t(i), i % 10 ? 0.18 : 0.3))); }
    return out;
  }],
  piano: ['Keys', 3, ({ v }) => { const y = [32, Y0, 40][v]; const e = v === 1 ? 20 : Y1; const n = [16, 14, 24][v]; const w = (X1 - X0) / n; return [seg(X0, v === 1 ? e : y, X1, v === 1 ? e : y, 0.3), ...range(n).map((i) => seg(X0 + i * w, y, X0 + i * w, e, 0.26)), ...range(n).filter((i) => ![2, 6].includes(i % 7)).map((i) => poly(rectPts(X0 + (i + 0.68) * w, y, w * 0.64, (e - y) * 0.6)))]; }],
  vinyl: ['Vinyl', 4, ({ v }) => {
    const [x, y, R] = [[62, 27, 24], [W, 27, 34], [W - 4, H + 6, 46], [42.8, 27, 25]][v];
    return [...range(floor((R - 9) / 0.8)).filter((i) => i % 9 !== 7).map((i) => ring(x, y, 9 + i * 0.8, 0.2)), disc(x, y, 7).k === 'shape' ? { ...(poly(arcPts(x, y, 7).slice(0, -1), arcPts(x, y, 1.1).slice(0, -1)) as Extract<Prim, { k: 'shape' }>) } : disc(x, y, 7)];
  }],
  aperture: ['Aperture', 3, ({ v }) => { const [x, y, R, n, q] = [[62, 27, 21, 7, 0.36], [62, 27, 21, 9, 0.6], [W, 27, 34, 8, 0.45]][v]; const c = ngon(x, y, R * q, n, 0.2); return [ring(x, y, R, 0.4), ring(x, y, R + 1.4, 0.24), ...c.map((p, i) => { const b = c[(i + 1) % n]; const [dx, dy] = [b[0] - p[0], b[1] - p[1]]; const l = hypot(dx, dy); const [ux, uy] = [dx / l, dy / l]; const B = (p[0] - x) * ux + (p[1] - y) * uy; const t = -B + sqrt(B * B - ((p[0] - x) ** 2 + (p[1] - y) ** 2 - R * R)); return seg(p[0], p[1], p[0] + ux * t, p[1] + uy * t, 0.36); })]; }],
  stave: ['Stave', 3, ({ r, v }) => { const f = (x: number, i: number) => [18, 27, 30][v] + i * 2.2 + [4, 9, 3][v] * sin(x * [0.07, 0.055, 0.1][v]) * (0.7 + 0.12 * i); const out: Prim[] = range(5).map((i) => line(xs(0.8).map((x) => [x, f(x, i)] as Pt), 0.24)); range(v === 1 ? 12 : 9).forEach((k) => { const x = 26 + k * (v === 1 ? 4.9 : 6.4); const y = f(x, floor(r() * 5)); out.push(poly(spin(arcPts(x, y, 1.35, 0, TAU, 1).slice(0, -1), -0.35, x, y)), seg(x + 1.2, y - 0.4, x + 1.2, y - 6.6, 0.28)); if (r() > 0.55) out.push(line(curve((t) => [x + 1.2 + t * 2, y - 6.6 + t * 2.6 + sin(t * 3) * 0.4], 0, 1, 10), 0.45)); }); return out; }],
  route: ['Flight path', 4, ({ r, v }) => { const legs = ([[[12, 40], [74, 14]], [[10, 14], [44, 40], [76, 12]], [[40, 44], [78, 10]], [[8, 44], [30, 16], [54, 40], [78, 12]]] as Pt[][])[v]; const out: Prim[] = []; legs.forEach(([x, y], i) => { out.push(disc(x, y, 0.9), ring(x, y, 2.1, 0.25)); const b = legs[i + 1]; if (!b) return; const m: Pt = [(x + b[0]) / 2 + (y - b[1]) * 0.18, (y + b[1]) / 2 - 11]; const p = curve((t) => [(1 - t) ** 2 * x + 2 * (1 - t) * t * m[0] + t * t * b[0], (1 - t) ** 2 * y + 2 * (1 - t) * t * m[1] + t * t * b[1]], 0.06, 0.94, 80); for (let k = 0; k < 80; k += 4) out.push(line(p.slice(k, k + 3), 0.36)); }); void r; return out; }],
};

const BOLD: Record<string, [string, number, Draw]> = {
  zebra: ['Op art', 5, ({ v }) => range(20).map((i) => {
    const f = [
      (x: number, k: number) => k * 2.9 - 6 + 6 * sin(x * 0.09) + 3 * sin(x * 0.21 + k * 0.1),
      (x: number, k: number) => 27 + (k - 10) * (1.2 + 3.4 * abs(sin(x * 0.055 + 0.6))),
      (x: number, k: number) => k * 2.9 - 2 + 11 * exp(-(((x - 60) / 11) ** 2)) * (k < 10 ? -1 : 1) * exp(-(((k - 10) / 7) ** 2)) * 1.1,
      (x: number, k: number) => k * 3.4 - 8 + x * 0.22 + 4 * sin(x * 0.06 + k * 0.3),
      (x: number, k: number) => k * 2.9 - 2 + (x > 43 ? 1.45 : 0),
    ][v];
    const x = xs(v === 4 ? 0.2 : 0.8);
    return poly([...x.map((t) => [t, f(t, i)] as Pt), ...x.slice().reverse().map((t) => [t, f(t, i + 0.5)] as Pt)]);
  })],
  burst: ['Sunburst', 5, ({ v }) => {
    const [x, y, n, r0] = [[W, 0, 40, 0], [42.8, 27, 32, 0], [62, 58, 44, 9], [62, 27, 24, 12], [X0, Y1, 48, 0]][v];
    return range(n).map((i) => { const a = (i * TAU) / n; const b = a + PI / n; return poly([[x + cos(a) * r0, y + sin(a) * r0], [x + cos(a) * 120, y + sin(a) * 120], [x + cos(b) * 120, y + sin(b) * 120], [x + cos(b) * r0, y + sin(b) * r0]]); });
  }],
  arches: ['Rainbow', 5, ({ v }) => {
    const [x, y, r0, n, w, g] = [[W, H, 8, 6, 3, 6.4], [62, H + 1, 6, 5, 1.8, 3.8], [W, H, 6, 18, 0.7, 2.2], [42.8, H + 1, 8, 7, 2.2, 5], [W, 27, 5, 5, 2.4, 5]][v];
    return range(n).map((i) => line(v === 4 ? arcPts(x, y, r0 + i * g) : arcPts(x, y, r0 + i * g, PI, TAU), w));
  }],
  split: ['Split', 6, ({ v }) => [
    [poly(rectPts(W / 2, Y0, W, H + 4))],
    [poly([[54, Y0], [X1, Y0], [X1, Y1], [34, Y1]])],
    [poly(rectPts(X0, 36, W + 4, 22))],
    [poly([[X1, Y0], [X1, Y1], [24, Y1]])],
    [poly([...curve((t) => [t, 34 + 8 * sin(t * 0.075)] as Pt, X0, X1, 80), [X1, Y1], [X0, Y1]])],
    [poly(rectPts(W - 24, Y0, 30, H + 4))],
  ][v]],
  stripes: ['Racing stripe', 6, ({ v }) => {
    if (v === 0) return [poly(rectPts(58, Y0, 6, 60)), poly(rectPts(66, Y0, 2, 60))];
    if (v === 1) return range(3).map((i) => poly([[50 + i * 9, Y0], [55 + i * 9, Y0], [25 + i * 9, Y1], [20 + i * 9, Y1]]));
    if (v === 2) return [poly(rectPts(X0, 12, W + 4, 4)), poly(rectPts(X0, 18, W + 4, 2)), poly(rectPts(X0, 22, W + 4, 0.8))];
    if (v === 3) return range(9).map((i) => poly(rectPts(40 + i * 5.4, Y0, 0.4 + i * 0.5, 60)));
    if (v === 4) return range(14).map((i) => poly([[X1 - i * 4.4, Y0], [X1 - i * 4.4 + 2.2, Y0], [X1 - i * 4.4 + 2.2 - 20, Y1], [X1 - i * 4.4 - 20, Y1]]));
    return [poly(rectPts(X0, 24.6, W + 4, 4.8))];
  }],
  dots: ['Big dots', 5, ({ r, v }) => {
    if (v === 1) return range(4).flatMap((j) => range(7).map((i) => ((i + j) % 2 ? disc(6.7 + i * 12, 9 + j * 12, 4.4) : ring(6.7 + i * 12, 9 + j * 12, 4.2, 0.4))));
    if (v === 2) return [disc(66, 27, 17), disc(41, 38, 4)];
    if (v === 3) return near(r, 60, 6).map(([x, y]) => disc(x, y, 0.8 + r() * 2.1));
    if (v === 4) return range(5).map((i) => disc(W - 8 - i * 15, 27, 7 - i * 1.35));
    return range(5).flatMap((j) => range(8).map((i) => disc(5.6 + i * 10.7, 5.6 + j * 10.7, 0.5 + 4 * clamp((i + j) / 11))));
  }],
  splash: ['Splash', 4, ({ r, v }) => { const [cx, cy, R] = [[62, 27, 11], [70, 14, 14], [42.8, 27, 14], [62, 27, 9]][v]; const blob = (x: number, y: number, q: number) => { const k = range(5).map(() => [r() * TAU, (0.03 + r() * 0.13) * (q > 4 ? 1 : 0.35)]); return poly(curve((a) => { const d = q * (1 + k.reduce((s, [p, m], i) => s + m * sin((i + 2) * a + p), 0)); return [x + cos(a) * d, y + sin(a) * d]; }, 0, TAU, 70).slice(0, -1)); }; return [blob(cx, cy, R), ...range(v === 3 ? 70 : 38).map(() => { const a = r() * TAU; const d = R * (1.25 + pow(r(), 1.5) * 2.4); return blob(cx + cos(a) * d, cy + sin(a) * d * 0.9, 0.25 + pow(r(), 3) * 2.4); })]; }],
  checker: ['Checker', 5, ({ v }) => { const s = [6, 3, 10.7, 6, 4.5][v]; const out: Prim[] = []; for (let j = 0; j * s < Y1; j++) for (let i = 0; i * s < X1; i++) { if ((i + j) % 2) continue; const [x, y] = [X1 - (i + 1) * s, Y0 + j * s]; if (v === 0 && x < 40) continue; if (v === 1 && y < 37) continue; if (v === 3) { const k = clamp((x - 10) / 60); if (k > 0.08) out.push(poly(rectPts(x + (s * (1 - k)) / 2, y + (s * (1 - k)) / 2, s * k, s * k))); continue; } if (v === 4 && x + y < 74) continue; out.push(poly(rectPts(x, y, s, s))); } return out; }],
  bolt: ['Lightning', 3, ({ r, v }) => { const go = (x: number, y: number, a: number, l: number, w: number): Prim[] => { const p: Pt[] = [[x, y]]; const out: Prim[] = []; while (l > 0 && on(x, y, 3)) { const s = 1.5 + r() * 3; a += (r() - 0.5) * 1.1 - (a - PI / 2) * 0.2; x += cos(a) * s; y += sin(a) * s; l -= s; p.push([x, y]); if (w > 0.25 && r() > 0.7) out.push(...go(x, y, a + (r() > 0.5 ? 0.8 : -0.8), l * 0.4, w * 0.45)); } return [ribbon(p, (i) => max(0.16, w * (1 - (i / p.length) * 0.6))), ...out]; }; return range([1, 3, 2][v]).flatMap((i) => go([60, 30 + i * 22, 50 + i * 20][v], Y0, PI / 2, 70, [1.2, 0.8, 1][v])); }],
  tiger: ['Tiger', 3, ({ n, r, v }) => { const o = r() * 50; return range([15, 22, 12][v]).flatMap((i) => { const y = Y0 + (i + 0.5) * (58 / [15, 22, 12][v]); return [0, 1].map((s) => { const l = 20 + abs(n(i * 0.8 + o, s * 9)) * 40; const p = curve((t) => [s ? X1 - t * l : X0 + t * l, y + s * 1.6 + 5 * n(t * 1.6 + i * 0.3, o + s) + t * 3], 0, 1, 30); return ribbon(p, (k) => [2.3, 1.4, 3.2][v] * pow(1 - k / 30, 0.7) * (0.8 + 0.5 * n(k * 0.3, i))); }); }); }],
};

const YOU: Record<string, [string, number, Draw]> = {
  morse: ['Morse', 4, ({ name, v }) => {
    const M = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(' ');
    const u = [1.15, 0.8, 1.9, 1.15][v];
    const seq: number[] = [];
    letters(name).forEach((l) => { M[l]?.split('').forEach((c) => seq.push(c === '.' ? 1 : 3)); seq.push(-2); });
    const draw = (y: number, from: number, to: number, start = 0, w = u * 0.8) => { const out: Prim[] = []; let x = from; for (let i = start; x < to; i++) { const s = seq[i % seq.length]; if (s < 0) { x += u * 2; continue; } out.push(line([[x + w / 2, y], [x + s * u - w / 2 + (s === 1 ? 0.01 : 0), y]], w)); x += (s + 1) * u; } return out; };
    const total = seq.reduce((t, s) => t + (s < 0 ? 2 : s + 1), 0) * u;
    if (v === 0) return total > 74 ? draw(27, 6.4, 79) : seqOnce(seq, u, (W - total) / 2, 27);
    if (v === 1) return range(19).flatMap((i) => draw(1.5 + i * 2.85, X0, X1, i * 7));
    if (v === 2) return range(3).flatMap((i) => draw(40 + i * 5, X0, X1, i * 11));
    return range(9).flatMap((i) => draw(4 + i * 5.75, 40 + (i % 3) * 5, X1, i * 5));
  }],
  braille: ['Braille', 3, ({ name, v }) => {
    const B = ['1', '12', '14', '145', '15', '124', '1245', '125', '24', '245', '13', '123', '134', '1345', '135', '1234', '12345', '1235', '234', '2345', '136', '1236', '2456', '1346', '13456', '1356'];
    const l = letters(name);
    const s = [2.5, 1.5, 3.6][v];
    const [cols, rows] = [[floor(74 / (s * 2.6)), 1], [16, 7], [8, 3]][v];
    const out: Prim[] = [];
    range(rows).forEach((j) => range(cols).forEach((i) => { const k = j * cols + i; if (v === 0 && k >= l.length) return; const code = B[l[k % l.length]] || ''; const n = v === 0 ? min(cols, l.length) : cols; const x = (W - (n * 2.6 - 1.6) * s) / 2 + i * s * 2.6; const y = (H - (rows * 3.7 - 1.7) * s) / 2 + j * s * 3.7; range(6).forEach((d) => out.push(code.includes(String(d + 1)) ? dot(x + floor(d / 3) * s, y + (d % 3) * s, s * 0.32) : dot(x + floor(d / 3) * s, y + (d % 3) * s, 0.15))); }));
    return out;
  }],
  binary: ['Binary', 4, ({ name, v }) => { const s = [3, 2.1, 4.4, 3][v]; const l = letters(name).map((c) => (c + 65).toString(2).padStart(8, '0')); const out: Prim[] = []; const nx = Math.ceil((v === 0 || v === 3 ? 48 : W + 4) / s); const ny = Math.ceil((H + 4) / s); range(ny).forEach((j) => range(nx).forEach((i) => { const b = l[floor((j * nx + i) / 8) % l.length][(j * nx + i) % 8]; const x = X1 - (nx - i - 0.5) * s; const y = Y0 + (j + 0.5) * s; if (b === '1') out.push(v === 3 ? poly(rectPts(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6)) : disc(x, y, s * 0.3)); else out.push(v === 3 ? line(rectPts(x - s * 0.26, y - s * 0.26, s * 0.52, s * 0.52), 0.2, true) : dot(x, y, 0.17)); })); return out; }],
  voice: ['Voice', 5, ({ r, v }) => { const n = [58, 90, 40, 58, 72][v]; const g = (v === 0 ? 74 : W + 2) / n; const [y, A] = [[27, 15], [27, 22], [44, 16], [27, 12], [27, 9]][v]; const p = range(4).map(() => [r() * TAU, 0.08 + r() * 0.35]); return range(n).map((i) => { const e = pow(sin((PI * (i + 0.5)) / n), 0.8); const h = max(0.5, A * e * abs(p.reduce((s, [a, f]) => s + sin(i * f + a), 0) / 2.6) * (0.65 + 0.5 * r())); const x = (v === 0 ? 5.8 : -1) + (i + 0.5) * g; if (v === 4) { const a = (i * TAU) / n; return seg(62 + cos(a) * 11, 27 + sin(a) * 11, 62 + cos(a) * (12 + h * 1.1), 27 + sin(a) * (12 + h * 1.1), 0.55); } return seg(x, y - h, x, v === 2 ? y : y + h, g * 0.44); }); }],
  print: ['Fingerprint', 4, ({ n, r, v }) => { const o = r() * 90; const [cx, cy, R, s] = [[62, 27, 22, 1.45], [62, 27, 22, 1.1], [W - 6, H - 6, 44, 1.9], [42.8, 27, 24, 1.45]][v]; const f = (x: number, y: number) => { const X = x - cx; const Y = y - cy; return hypot(X * 1.25, Y * 0.86 + 3 * exp(-X * X * 0.02)) + 4.4 * n(x * 0.055 + o, y * 0.055) + 1.3 * n(x * 0.16, y * 0.16 + o); }; return contourSet(f, range(40).map((i) => 0.6 + i * s), cx - R, cy - R * 1.2, R * 2, R * 2.4).flatMap((p) => only(p, (x, y) => ((x - cx) / R) ** 2 * 1.5 + ((y - cy) / R) ** 2 * 0.92 < 1 && n(x * 0.5, y * 0.5 + o) > -0.62, v === 1 ? 0.4 : 0.55)); }],
  constellation: ['Your stars', 4, ({ name, r, v }) => { const l = letters(name).slice(0, 14); const p = l.map((c, i) => [mix(v === 1 ? 6 : 38, 80, (i + 0.5) / l.length) + (r() - 0.5) * 3, 7 + ((c * 7 + i * 11) % 26) * 1.55] as Pt); const bg = range([70, 90, 0, 160][v]).map(() => dot(mix(X0, X1, r()), mix(Y0, Y1, r()), 0.12 + r() * 0.12)); return [...bg, ...p.slice(1).map((q, i) => { const a = p[i]; const d = hypot(q[0] - a[0], q[1] - a[1]); const k = 1.3 / d; return seg(mix(a[0], q[0], k), mix(a[1], q[1], k), mix(q[0], a[0], k), mix(q[1], a[1], k), 0.2); }), ...p.flatMap(([x, y], i) => (l[i] % 3 === 0 ? [poly(starPts(x, y, 1.6, 0.4, 4))] : [disc(x, y, 0.45 + (l[i] % 4) * 0.12)]))]; }],
  barcode: ['Barcode', 4, ({ r, v }) => { const [x0, x1, y0, y1] = [[44, 79.2, 8, 46], [X0, X1, 40, Y1], [X0, X1, Y0, Y1], [71, X1, Y0, Y1]][v]; const out: Prim[] = []; if (v === 3) { let y = Y0; while (y < Y1) { const w = pick(r, [0.4, 0.4, 0.8, 1.2, 1.8]); out.push(poly(rectPts(x0, y, x1 - x0, w))); y += w + pick(r, [0.5, 0.5, 0.9, 1.4]); } return out; } let x = x0; while (x < x1) { const w = pick(r, [0.4, 0.4, 0.8, 1.2, 1.8]); if (x + w <= x1) out.push(poly(rectPts(x, y0, w, y1 - y0))); x += w + pick(r, [0.5, 0.5, 0.9, 1.4]); } return out; }],
  aura: ['Aura', 5, ({ name, r, v }) => { const l = letters(name); const [cx, cy, R] = [[62, 27, 8], [62, 27, 5], [W, 27, 12], [42.8, 27, 9], [62, 27, 8]][v]; const n = [22, 34, 30, 20, 11][v]; const ph = r() * TAU; return range(n).map((i) => line(range(180).map((k) => { const a = (k * TAU) / 180; const q = l.slice(0, 8).reduce((s, c, m) => s + sin((m + 2) * a + c * 0.5 + ph + i * 0.06) * ((c % 5) + 1), 0) / 24; const d = R + i * [0.62, 0.55, 0.9, 0.7, 1.3][v] + q * (1.2 + i * 0.32); return [cx + cos(a) * d, cy + sin(a) * d] as Pt; }), v === 4 ? 0.45 : 0.2, true)); }],
  dna: ['Signature code', 3, ({ name, r, v }) => { const l = letters(name); const n = [9, 14, 6][v]; const s = 48 / n; const out: Prim[] = []; const half = Math.ceil(n / 2); const g = range(n).map(() => range(half).map((_, i) => (r() + (l[i % l.length] % 5) * 0.03) > 0.52)); g.forEach((row, j) => range(n).forEach((i) => { if (row[min(i, n - 1 - i)]) out.push(v === 1 ? disc(37 + (i + 0.5) * s, 3 + (j + 0.5) * s, s * 0.42) : poly(rectPts(37 + i * s, 3 + j * s, s * 1.002, s * 1.002))); })); return out; }],
};
function seqOnce(seq: number[], u: number, x: number, y: number): Prim[] {
  const w = u * 0.8;
  return seq.flatMap((s) => { if (s < 0) { x += u * 2; return []; } const p = line([[x + w / 2, y], [x + s * u - w / 2 + (s === 1 ? 0.01 : 0), y]], w); x += (s + 1) * u; return [p]; });
}
function contourSet(f: (x: number, y: number) => number, ls: number[], x: number, y: number, w: number, h: number): Pt[][] {
  return ls.flatMap((l) => contour(f, l, { x, y, w, h }, 110, 120).map((c) => (c.closed ? [...c.p, c.p[0]] : c.p)));
}

const FRAMES: Record<string, [string, number, Draw]> = {
  hairline: ['Hairline', 6, ({ v }) => {
    const f = (m: number, r: number, w: number) => line(roundRect(m, m, W - m * 2, H - m * 2, r), w, true);
    return [[f(3.4, 1.6, 0.25)], [f(3, 1.8, 0.7), f(4.4, 0.8, 0.2)], [f(3.4, 0.01, 0.25), f(4.4, 0.01, 0.25), f(5.4, 0.01, 0.25)], [f(2.6, 2.2, 1.3)], [f(4, 23, 0.3)], range(6).map((i) => f(2.4 + i * 0.95, 2.6 - i * 0.3, 0.22))][v];
  }],
  corners: ['Corners', 5, ({ v }) => {
    const m = 4.4;
    const c: [number, number, number, number][] = [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]];
    return c.flatMap(([x, y, a, b], i) => {
      if (v === 0) return [line([[x, y + b * 6], [x, y], [x + a * 6, y]], 0.35)];
      if (v === 1) return i === 1 || i === 2 ? [line([[x, y + b * 14], [x, y], [x + a * 22, y]], 0.35)] : [];
      if (v === 2) return range(5).map((k) => line([[x, y + b * (9 - k * 1.6)], [x + a * (9 - k * 1.6), y]], 0.28));
      if (v === 3) return [line(arcPts(x, y, 6, a > 0 ? (b > 0 ? 0 : -PI / 2) : b > 0 ? PI / 2 : PI, a > 0 ? (b > 0 ? PI / 2 : 0) : b > 0 ? PI : PI * 1.5), 0.35), line(arcPts(x, y, 4, a > 0 ? (b > 0 ? 0 : -PI / 2) : b > 0 ? PI / 2 : PI, a > 0 ? (b > 0 ? PI / 2 : 0) : b > 0 ? PI : PI * 1.5), 0.2)];
      return [seg(x - a * 5, y, x - a * 1.4, y, 0.22), seg(x, y - b * 5, x, y - b * 1.4, 0.22)];
    });
  }],
  ticket: ['Ticket', 4, ({ v }) => {
    const x = [60, 60, W / 2, 26][v];
    const m = 3.4;
    const p = v === 1 ? [] : [line([...curve((t) => [x + cos(t) * 3, m + sin(t) * 3], 0, PI, 14).reverse().map((q) => q as Pt).reverse()], 0.3), line(curve((t) => [x + cos(t) * 3, H - m + sin(t) * 3], PI, TAU, 14), 0.3), line([[x - 3, m], [m + 2, m], [m, m + 2], [m, H - m - 2], [m + 2, H - m], [x - 3, H - m]], 0.3), line([[x + 3, m], [W - m - 2, m], [W - m, m + 2], [W - m, H - m - 2], [W - m - 2, H - m], [x + 3, H - m]], 0.3)];
    return [...p, ...range(v === 1 ? 29 : 17).map((i) => { const y = v === 1 ? Y0 + i * 2 : 8.6 + i * 2.28; return seg(x, y, x, y + 1.1, 0.35); })];
  }],
  deco: ['Gatsby', 4, ({ v }) => {
    const out: Prim[] = [];
    const m = 3;
    const f = (o: number, c: number, w: number) => line([[m + o + c, m + o], [W - m - o - c, m + o], [W - m - o - c, m + o + c / 2], [W - m - o - c / 2, m + o + c / 2], [W - m - o - c / 2, m + o + c], [W - m - o, m + o + c], [W - m - o, H - m - o - c], [W - m - o - c / 2, H - m - o - c], [W - m - o - c / 2, H - m - o - c / 2], [W - m - o - c, H - m - o - c / 2], [W - m - o - c, H - m - o], [m + o + c, H - m - o], [m + o + c, H - m - o - c / 2], [m + o + c / 2, H - m - o - c / 2], [m + o + c / 2, H - m - o - c], [m + o, H - m - o - c], [m + o, m + o + c], [m + o + c / 2, m + o + c], [m + o + c / 2, m + o + c / 2], [m + o + c, m + o + c / 2]], w, true);
    out.push(f(0, 5, 0.4));
    if (v !== 3) out.push(f(1.3, 5, 0.22));
    if (v === 1 || v === 2) [[W / 2, m, 1], [W / 2, H - m, -1]].forEach(([x, y, s]) => range(9).forEach((i) => { const a = (s * PI * (i + 0.5)) / 9; out.push(seg(x + cos(a) * 3, y + sin(a) * 3, x + cos(a) * (6 + (i % 2) * 2), y + sin(a) * (6 + (i % 2) * 2), 0.3)); }));
    if (v === 2) [m, W - m].forEach((x, k) => range(5).forEach((i) => out.push(line([[x, 27 - 9 + i * 1.8], [x + (k ? -1 : 1) * (6 - i * 1.2), 27], [x, 27 + 9 - i * 1.8]], 0.24))));
    return out;
  }],
  film: ['Film strip', 3, ({ v }) => { const s = [5.35, 3.6, 5.35][v]; const h = [3, 2, 3][v]; return [2.2, H - 2.2 - h].flatMap((y) => range(Math.ceil((W + 4) / s)).map((i) => (v === 2 ? line(roundRect(-1 + i * s, y, s * 0.58, h, 0.6), 0.28, true) : poly(roundRect(-1 + i * s, y, s * 0.58, h, 0.6))))); }],
  hud: ['Viewfinder', 3, ({ v }) => { const out: Prim[] = []; const m = 5; [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]].forEach(([x, y, a, b]) => out.push(line([[x, y + b * 7], [x, y], [x + a * 7, y]], 0.55))); if (v !== 2) out.push(seg(W / 2 - 2.4, m, W / 2 + 2.4, m, 0.3), seg(W / 2 - 2.4, H - m, W / 2 + 2.4, H - m, 0.3)); if (v === 1) out.push(disc(W - m - 3, m + 3, 1), ...range(13).map((i) => seg(W - m, 15 + i * 2, W - m - (i % 3 ? 1 : 2.2), 15 + i * 2, 0.24))); if (v === 2) out.push(...[W / 3, (W * 2) / 3].map((x) => seg(x, m, x, H - m, 0.16)), ...[H / 3, (H * 2) / 3].map((y) => seg(m, y, W - m, y, 0.16))); return out; }],
  rope: ['Rope', 2, ({ v }) => { const m = 3.8; const out: Prim[] = []; const side = (x0: number, y0: number, x1: number, y1: number) => { const l = hypot(x1 - x0, y1 - y0); [0, PI].forEach((ph) => out.push(line(curve((t) => { const o = 0.75 * sin((t * l * PI) / 2.4 + ph); const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l]; return [mix(x0, x1, t) - uy * o, mix(y0, y1, t) + ux * o]; }, 0, 1, round(l * 4)), 0.32))); }; side(m, m, W - m, m); side(m, H - m, W - m, H - m); if (v === 0) { side(m, m, m, H - m); side(W - m, m, W - m, H - m); } return out; }],
  notch: ['Plaque', 4, ({ v }) => { const m = 3.8; const c = [6, 6, 11, 6][v]; const q = (x: number, y: number, a: number): Pt[] => curve((t) => [x + cos(t) * c, y + sin(t) * c], a, a - PI / 2, 14); const f = (o: number): Pt[] => [...q(W - m - o, m + o, PI), ...q(W - m - o, H - m - o, PI * 1.5), ...q(m + o, H - m - o, 0), ...q(m + o, m + o, PI / 2)]; const cut: Pt[] = [[m + c, m], [W - m - c, m], [W - m, m + c], [W - m, H - m - c], [W - m - c, H - m], [m + c, H - m], [m, H - m - c], [m, m + c]]; if (v === 1) return [line(cut, 0.35, true)]; if (v === 3) return [line([cut[0], cut[1]], 0.35), line([cut[2], cut[3]], 0.35), line([cut[4], cut[5]], 0.35), line([cut[6], cut[7]], 0.35), ...[[m + 2, m + 2], [W - m - 2, m + 2], [m + 2, H - m - 2], [W - m - 2, H - m - 2]].map(([x, y]) => poly(ngon(x, y, 1.2, 4)))]; return [line(f(0), 0.35, true), ...(v === 2 ? [line(f(1.3), 0.2, true)] : [])]; }],
  rules: ['Rules', 5, ({ v }) => [
    [seg(6.4, 6.4, W - 6.4, 6.4, 0.25), seg(6.4, H - 6.4, W - 6.4, H - 6.4, 0.25)],
    [seg(W / 2, Y0, W / 2, Y1, 0.25)],
    [seg(X0, 34, X1, 34, 0.25)],
    [seg(X0, 34, X1, 34, 0.25), seg(58, Y0, 58, 34, 0.25)],
    [seg(X0, H / 2, X1, H / 2, 0.2), seg(W / 2, Y0, W / 2, Y1, 0.2), ring(W / 2, H / 2, 12, 0.2)],
  ][v]],
};

const GROUPS: [Kind, Record<string, [string, number, Draw]>][] = [
  ['lines', LINES], ['dots', DOTS], ['shapes', SHAPES], ['heritage', HERITAGE], ['nature', NATURE], ['space', SPACE], ['tech', TECH], ['bold', BOLD], ['you', YOU], ['frames', FRAMES],
];
export const ART: Record<string, Art> = Object.fromEntries(
  GROUPS.flatMap(([kind, g]) => Object.entries(g).map(([id, [label, n, draw]]) => [id, { label, kind, n, draw }])),
);
export const ART_KEYS = Object.keys(ART);

export interface ArtChoice {
  id: string;
  v: number;
  /** 0 as drawn, 1 mirrored, 2 upside down, 3 both. */
  flip: number;
  zoom: number;
  /** Line thickness, 1 as drawn. */
  weight: number;
}

const kept = new Map<string, Prim[]>();
/** One pattern, ready to lay on a card. Kept, because the preview asks for it often. */
export function drawArt(a: ArtChoice, name: string): Prim[] {
  const art = ART[a.id];
  if (!art) return [];
  const mine = art.kind === 'you' ? name.normalize('NFKD').toUpperCase().replace(/[^A-Z]/g, '') : '';
  const key = [a.id, a.v, a.flip, a.zoom, a.weight, mine].join('|');
  const hit = kept.get(key);
  if (hit) return hit;
  const seed = `${a.id}${a.v}${mine}`;
  const r = random(seed);
  const n = noise(random(`${seed}n`));
  const cx = art.kind === 'frames' ? W / 2 : W * 0.62;
  const move = ([x, y]: Pt): Pt => {
    const zx = cx + (x - cx) * a.zoom;
    const zy = H / 2 + (y - H / 2) * a.zoom;
    return [a.flip & 1 ? W - zx : zx, a.flip & 2 ? H - zy : zy];
  };
  const out = art
    .draw({ r, n, v: min(a.v, art.n - 1), name: mine })
    .map((p): Prim => {
      if (p.k === 'dot') { const [x, y] = move([p.x, p.y]); return { ...p, x, y, r: p.r * a.zoom * (0.6 + 0.4 * a.weight) }; }
      if (p.k === 'line') return { ...p, p: p.p.map(move), w: max(0.12, p.w * a.weight * (0.5 + 0.5 * a.zoom)) };
      return { ...p, c: p.c.map((s) => (s[0] === 'Z' ? s : s[0] === 'C' ? ['C', ...move([s[1], s[2]]), ...move([s[3], s[4]]), ...move([s[5], s[6]])] : [s[0], ...move([s[1], s[2]])]) as (typeof p.c)[number]) };
    })
    // Off the card entirely: not worth keeping.
    .filter((p) => (p.k === 'dot' ? on(p.x, p.y, 1) : p.k === 'line' ? p.p.some(([x, y]) => on(x, y, 1)) || p.p.length === 2 : true));
  if (kept.size > 400) kept.delete(kept.keys().next().value!);
  kept.set(key, out);
  return out;
}
export { clear };
