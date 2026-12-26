/** geometry.ts — the drawing kit every card is made from. Units are millimetres. */

export const W = 85.6;
export const H = 54;
/** How far artwork runs past the cut edge, so trimming never leaves a gap. */
export const BLEED = 2;

export type Pt = [number, number];
export type Cmd = ['M' | 'L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];
/** `ink` is what gets engraved. `base` is bare metal, used to cut shapes back out of solid ink. */
export type Tone = 'ink' | 'base';

export type Prim =
  | { k: 'line'; p: Pt[]; w: number; closed?: boolean }
  | { k: 'dot'; x: number; y: number; r: number }
  /** A filled (or, with `w`, outlined) shape. */
  | { k: 'shape'; c: Cmd[]; w?: number; eo?: boolean; tone?: Tone };

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

// --- Building -----------------------------------------------------------------

export const line = (p: Pt[], w = 0.25, closed = false): Prim => ({ k: 'line', p, w, closed });
export const seg = (x1: number, y1: number, x2: number, y2: number, w = 0.25): Prim => line([[x1, y1], [x2, y2]], w);
export const dot = (x: number, y: number, r: number): Prim => ({ k: 'dot', x, y, r });
export const poly = (...rings: Pt[][]): Prim => ({
  k: 'shape',
  eo: rings.length > 1,
  c: rings.flatMap((ring) => [...ring.map((p, i) => [i ? 'L' : 'M', p[0], p[1]] as Cmd), ['Z'] as Cmd]),
});
export const rectPts = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export function curve(f: (t: number) => Pt, from: number, to: number, n: number): Pt[] {
  return range(n + 1).map((i) => f(from + ((to - from) * i) / n));
}
export const arcPts = (x: number, y: number, r: number, a0 = 0, a1 = Math.PI * 2, ry = r): Pt[] =>
  curve((a) => [x + Math.cos(a) * r, y + Math.sin(a) * ry], a0, a1, Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.sqrt(Math.max(r, ry))) * 5)));
export const ring = (x: number, y: number, r: number, w = 0.25): Prim => line(arcPts(x, y, r).slice(0, -1), w, true);
export const disc = (x: number, y: number, r: number): Prim => poly(arcPts(x, y, r).slice(0, -1));
export const ngon = (x: number, y: number, r: number, n: number, turn = 0): Pt[] =>
  range(n).map((i) => [x + Math.cos(turn + (i * 2 * Math.PI) / n) * r, y + Math.sin(turn + (i * 2 * Math.PI) / n) * r]);
export const starPts = (x: number, y: number, r1: number, r2: number, n: number, turn = -Math.PI / 2): Pt[] =>
  range(n * 2).map((i) => {
    const r = i % 2 ? r2 : r1;
    const a = turn + (i * Math.PI) / n;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
export function roundRect(x: number, y: number, w: number, h: number, r: number): Pt[] {
  const q = (cx: number, cy: number, a: number) => curve((t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r], a, a + Math.PI / 2, 8);
  return [...q(x + w - r, y + r, -Math.PI / 2), ...q(x + w - r, y + h - r, 0), ...q(x + r, y + h - r, Math.PI / 2), ...q(x + r, y + r, Math.PI)];
}
/** A line whose thickness changes along its length. */
export function ribbon(p: Pt[], width: (i: number) => number): Prim {
  const a: Pt[] = [];
  const b: Pt[] = [];
  p.forEach(([x, y], i) => {
    const [x0, y0] = p[Math.max(0, i - 1)];
    const [x1, y1] = p[Math.min(p.length - 1, i + 1)];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const h = width(i) / 2;
    a.push([x - ((y1 - y0) / len) * h, y + ((x1 - x0) / len) * h]);
    b.unshift([x + ((y1 - y0) / len) * h, y - ((x1 - x0) / len) * h]);
  });
  return poly([...a, ...b]);
}

// --- Chance, repeatable ---------------------------------------------------------

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function random(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Smooth noise, roughly −1…1. */
export function noise(rnd: () => number) {
  const perm = range(256);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const g = range(256).map(() => rnd() * Math.PI * 2);
  const at = (ix: number, iy: number, dx: number, dy: number) => {
    const a = g[perm[(perm[ix & 255] + iy) & 255]];
    return Math.cos(a) * dx + Math.sin(a) * dy;
  };
  const s = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = s(fx);
    const top = at(ix, iy, fx, fy) * (1 - u) + at(ix + 1, iy, fx - 1, fy) * u;
    const low = at(ix, iy + 1, fx, fy - 1) * (1 - u) + at(ix + 1, iy + 1, fx - 1, fy - 1) * u;
    return (top * (1 - s(fy)) + low * s(fy)) * 1.5;
  };
}

// --- Contours -------------------------------------------------------------------

/** Follow every line where `f` equals `level`, over a grid of nx × ny cells. */
export function contour(f: (x: number, y: number) => number, level: number, b: Box, nx: number, ny: number): { p: Pt[]; closed: boolean }[] {
  const dx = b.w / nx;
  const dy = b.h / ny;
  const v = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(b.x + i * dx, b.y + j * dy) - level;
  return trace(v, nx, ny).map(({ p, closed }) => ({ closed, p: p.map(([x, y]) => [b.x + x * dx, b.y + y * dy] as Pt) }));
}

/** Marching squares on a grid of values, joined into long lines. Coordinates are in cells. */
export function trace(v: ArrayLike<number>, nx: number, ny: number): { p: Pt[]; closed: boolean }[] {
  const s = nx + 1;
  // Each crossed grid edge gets an id: horizontal edges even, vertical odd.
  const links = new Map<number, number[]>();
  const join = (a: number, c: number) => {
    links.has(a) ? links.get(a)!.push(c) : links.set(a, [c]);
    links.has(c) ? links.get(c)!.push(a) : links.set(c, [a]);
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * s + i;
      const tl = v[k] > 0;
      const tr = v[k + 1] > 0;
      const bl = v[k + s] > 0;
      const br = v[k + s + 1] > 0;
      const cut: number[] = [];
      if (tl !== tr) cut.push(k * 2);
      if (tr !== br) cut.push((k + 1) * 2 + 1);
      if (bl !== br) cut.push((k + s) * 2);
      if (tl !== bl) cut.push(k * 2 + 1);
      if (cut.length === 2) join(cut[0], cut[1]);
      else if (cut.length === 4) {
        const mid = v[k] + v[k + 1] + v[k + s] + v[k + s + 1] > 0;
        if (mid === tl) {
          join(cut[0], cut[1]);
          join(cut[2], cut[3]);
        } else {
          join(cut[0], cut[3]);
          join(cut[1], cut[2]);
        }
      }
    }
  const at = (e: number): Pt => {
    const k = e >> 1;
    const i = k % s;
    const j = (k - i) / s;
    const next = e & 1 ? k + s : k + 1;
    const t = v[k] / (v[k] - v[next]);
    return e & 1 ? [i, j + t] : [i + t, j];
  };
  const seen = new Set<number>();
  const walk = (start: number) => {
    const p: Pt[] = [];
    let e: number | undefined = start;
    while (e !== undefined && !seen.has(e)) {
      seen.add(e);
      p.push(at(e));
      e = links.get(e)!.find((n) => !seen.has(n));
    }
    return p;
  };
  const out: { p: Pt[]; closed: boolean }[] = [];
  links.forEach((n, e) => {
    if (n.length === 1 && !seen.has(e)) out.push({ p: walk(e), closed: false });
  });
  links.forEach((_, e) => {
    if (!seen.has(e)) out.push({ p: walk(e), closed: true });
  });
  return out.filter((l) => l.p.length > 2);
}

/** Drop points that don't change the shape by more than `tol`. */
export function simplify(p: Pt[], tol: number): Pt[] {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const todo: [number, number][] = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    const [ax, ay] = p[a];
    const dx = p[b][0] - ax;
    const dy = p[b][1] - ay;
    const len = Math.hypot(dx, dy);
    let far = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = len < 1e-9 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs(dy * (p[i][0] - ax) - dx * (p[i][1] - ay)) / len;
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far > tol) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return p.filter((_, i) => keep[i]);
}

// --- Paths ----------------------------------------------------------------------

/** SVG path text → plain moves, lines and curves. */
export function parsePath(d: string): Cmd[] {
  const out: Cmd[] = [];
  const re = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)/g;
  const tok: (string | number)[] = [];
  // Arc flags may be written without spaces, so split them by position.
  let cmd = '';
  let n = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    if (m[1]) {
      cmd = m[1];
      n = 0;
      tok.push(cmd);
    } else {
      if (cmd.toLowerCase() === 'a' && (n % 7 === 3 || n % 7 === 4) && m[2].length > 1) {
        tok.push(Number(m[2][0]));
        re.lastIndex = m.index + 1;
      } else tok.push(Number(m[2]));
      n++;
    }
  }
  let i = 0;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let px = 0;
  let py = 0;
  let last = '';
  const num = () => tok[i++] as number;
  let c = '';
  while (i < tok.length) {
    if (typeof tok[i] === 'string') c = tok[i++] as string;
    else if (c === 'M') c = 'L';
    else if (c === 'm') c = 'l';
    const rel = c === c.toLowerCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    const C = c.toUpperCase();
    if (C === 'Z') {
      out.push(['Z']);
      x = sx;
      y = sy;
    } else if (C === 'M' || C === 'L') {
      x = ox + num();
      y = oy + num();
      out.push([C, x, y]);
      if (C === 'M') [sx, sy] = [x, y];
    } else if (C === 'H') out.push(['L', (x = ox + num()), y]);
    else if (C === 'V') out.push(['L', x, (y = oy + num())]);
    else if (C === 'C' || C === 'S') {
      const smooth = C === 'S';
      const x1 = smooth ? (/[CS]/.test(last) ? 2 * x - px : x) : ox + num();
      const y1 = smooth ? (/[CS]/.test(last) ? 2 * y - py : y) : oy + num();
      px = ox + num();
      py = oy + num();
      x = ox + num();
      y = oy + num();
      out.push(['C', x1, y1, px, py, x, y]);
    } else if (C === 'Q' || C === 'T') {
      const qx = C === 'T' ? (/[QT]/.test(last) ? 2 * x - px : x) : ox + num();
      const qy = C === 'T' ? (/[QT]/.test(last) ? 2 * y - py : y) : oy + num();
      const nx = ox + num();
      const ny = oy + num();
      out.push(quad(x, y, qx, qy, nx, ny));
      [px, py, x, y] = [qx, qy, nx, ny];
    } else if (C === 'A') {
      const rx = num();
      const ry = num();
      const rot = num();
      const large = num();
      const sweep = num();
      const nx = ox + num();
      const ny = oy + num();
      out.push(...arcTo(x, y, rx, ry, rot, large, sweep, nx, ny));
      x = nx;
      y = ny;
    } else break;
    last = C;
  }
  return out;
}

export const quad = (x0: number, y0: number, qx: number, qy: number, x: number, y: number): Cmd => [
  'C',
  x0 + ((qx - x0) * 2) / 3,
  y0 + ((qy - y0) * 2) / 3,
  x + ((qx - x) * 2) / 3,
  y + ((qy - y) * 2) / 3,
  x,
  y,
];

function arcTo(x1: number, y1: number, rx: number, ry: number, rot: number, large: number, sweep: number, x2: number, y2: number): Cmd[] {
  if (!rx || !ry) return [['L', x2, y2]];
  const phi = (rot * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const ax = cos * dx + sin * dy;
  const ay = -sin * dx + cos * dy;
  const grow = Math.sqrt(Math.max(1, (ax * ax) / (rx * rx) + (ay * ay) / (ry * ry)));
  rx *= grow;
  ry *= grow;
  const k =
    (large === sweep ? -1 : 1) *
    Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * ay * ay - ry * ry * ax * ax) / (rx * rx * ay * ay + ry * ry * ax * ax)));
  const cxp = (k * rx * ay) / ry;
  const cyp = (-k * ry * ax) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const a0 = Math.atan2((ay - cyp) / ry, (ax - cxp) / rx);
  let da = Math.atan2((-ay - cyp) / ry, (-ax - cxp) / rx) - a0;
  if (sweep && da < 0) da += Math.PI * 2;
  if (!sweep && da > 0) da -= Math.PI * 2;
  const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 2) - 1e-9));
  const t = (4 / 3) * Math.tan(da / n / 4);
  const at = (a: number, ox: number, oy: number): Pt => {
    const ux = rx * (Math.cos(a) + ox);
    const uy = ry * (Math.sin(a) + oy);
    return [cos * ux - sin * uy + cx, sin * ux + cos * uy + cy];
  };
  return range(n).map((i) => {
    const a = a0 + (da * i) / n;
    const b = a0 + (da * (i + 1)) / n;
    const p1 = at(a, -t * Math.sin(a), t * Math.cos(a));
    const p2 = at(b, t * Math.sin(b), -t * Math.cos(b));
    const p = i === n - 1 ? ([x2, y2] as Pt) : at(b, 0, 0);
    return ['C', ...p1, ...p2, ...p] as Cmd;
  });
}

const K = 0.5522847498;
export const circleCmds = (x: number, y: number, r: number): Cmd[] => [
  ['M', x + r, y],
  ['C', x + r, y + r * K, x + r * K, y + r, x, y + r],
  ['C', x - r * K, y + r, x - r, y + r * K, x - r, y],
  ['C', x - r, y - r * K, x - r * K, y - r, x, y - r],
  ['C', x + r * K, y - r, x + r, y - r * K, x + r, y],
  ['Z'],
];

/** Move every point of a drawing. `scale` also scales outline widths. */
export function mapCmds(c: Cmd[], f: (x: number, y: number) => Pt): Cmd[] {
  return c.map((s) => {
    if (s[0] === 'Z') return s;
    if (s[0] === 'C') return ['C', ...f(s[1], s[2]), ...f(s[3], s[4]), ...f(s[5], s[6])] as Cmd;
    return [s[0], ...f(s[1], s[2])] as Cmd;
  });
}
export function mapPrim(p: Prim, f: (x: number, y: number) => Pt, scale = 1): Prim {
  if (p.k === 'dot') {
    const [x, y] = f(p.x, p.y);
    return { ...p, x, y, r: p.r * scale };
  }
  if (p.k === 'line') return { ...p, p: p.p.map(([x, y]) => f(x, y)), w: p.w * scale };
  return { ...p, c: mapCmds(p.c, f), w: p.w && p.w * scale };
}

export function bounds(prims: Prim[]): Box {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (x: number, y: number, r = 0) => {
    x0 = Math.min(x0, x - r);
    y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r);
    y1 = Math.max(y1, y + r);
  };
  for (const p of prims) {
    if (p.k === 'dot') add(p.x, p.y, p.r);
    else if (p.k === 'line') p.p.forEach(([x, y]) => add(x, y, p.w / 2));
    else for (const s of p.c) for (let i = 1; i < s.length; i += 2) add(s[i] as number, s[i + 1] as number, (p.w || 0) / 2);
  }
  return x0 === Infinity ? { x: 0, y: 0, w: 0, h: 0 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
export const grow = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + by * 2, h: b.h + by * 2 });
export const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// --- Making room ------------------------------------------------------------------

/** Clear artwork out of the boxes where words and codes sit. Lines stop cleanly at the edge. */
export function clear(prims: Prim[], boxes: Box[]): Prim[] {
  if (!boxes.length) return prims;
  const inside = (x: number, y: number, r = 0) => boxes.some((b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r);
  const out: Prim[] = [];
  const cuts = new Set<Box>();
  for (const p of prims) {
    if (p.k === 'dot') {
      if (!inside(p.x, p.y, p.r)) out.push(p);
    } else if (p.k === 'shape') {
      const b = bounds([p]);
      const hit = boxes.filter((k) => overlaps(b, k));
      if (!hit.length) out.push(p);
      else if (!p.w && Math.max(b.w, b.h) > 16) {
        // Too big to leave out: keep it and cut a window for the words.
        out.push(p);
        hit.forEach((k) => cuts.add(k));
      }
    } else {
      const pts = p.closed ? [...p.p, p.p[0]] : p.p;
      const b = bounds([p]);
      if (!boxes.some((k) => overlaps(b, k))) {
        out.push(p);
        continue;
      }
      let run: Pt[] = [];
      let cut = false;
      const flush = () => {
        // A sliver left beside the words reads as a speck of dust.
        const long = run.reduce((n, q, i) => (i ? n + Math.hypot(q[0] - run[i - 1][0], q[1] - run[i - 1][1]) : 0), 0);
        if (run.length > 1 && (!cut || long > 1)) out.push({ k: 'line', p: run, w: p.w });
        run = [];
      };
      // Long straight lines are walked in small steps, so a box in the middle is noticed.
      let prev: Pt | null = null;
      const step = (q: Pt) => {
        const hidden = inside(q[0], q[1], p.w / 2);
        if (prev && hidden !== inside(prev[0], prev[1], p.w / 2)) {
          cut = true;
          let a = prev;
          let c = q;
          for (let i = 0; i < 9; i++) {
            const m: Pt = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
            if (inside(m[0], m[1], p.w / 2) === hidden) c = m;
            else a = m;
          }
          if (hidden) {
            run.push(a);
            flush();
          } else run = [c];
        }
        if (!hidden) run.push(q);
        prev = q;
      };
      pts.forEach((q, i) => {
        if (i) {
          const [x0, y0] = pts[i - 1];
          const n = Math.floor(Math.hypot(q[0] - x0, q[1] - y0) / 1.2);
          for (let s = 1; s < n; s++) step([x0 + ((q[0] - x0) * s) / n, y0 + ((q[1] - y0) * s) / n]);
        }
        step(q);
      });
      flush();
    }
  }
  cuts.forEach((k) => out.push({ ...poly(rectPts(k.x, k.y, k.w, k.h)), tone: 'base' } as Prim));
  return out;
}
