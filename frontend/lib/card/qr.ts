/** qr.ts — the QR code, drawn four ways. Every style keeps the shapes phones look for. */
import QRCode from 'qrcode';
import type { QrStyle } from './index';
import { arcPts, disc, dot, poly, rectPts, roundRect, type Prim, type Pt } from './geometry';

/** A square code `size` mm wide at x,y. `hole` leaves the middle clear for a logo. */
export function qrPrims(url: string, x: number, y: number, size: number, style: QrStyle, hole: boolean): { prims: Prim[]; hole: number } {
  const { size: n, data } = QRCode.create(url, { errorCorrectionLevel: hole ? 'H' : 'M' }).modules;
  const m = size / n;
  const mid = hole ? Math.floor((n * 0.24) / 2) * 2 + 1 : 0;
  const lo = (n - mid) / 2;
  const eye = (r: number, c: number) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
  const on = (r: number, c: number) =>
    r >= 0 && c >= 0 && r < n && c < n && !eye(r, c) && !(hole && r >= lo && r < lo + mid && c >= lo && c < lo + mid) && Boolean(data[r * n + c]);
  const out: Prim[] = [];

  if (style === 'dots') {
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (on(r, c)) out.push(dot(x + (c + 0.5) * m, y + (r + 0.5) * m, m * 0.44));
  } else if (style === 'bars') {
    for (let c = 0; c < n; c++)
      for (let r = 0; r < n; r++) {
        if (!on(r, c)) continue;
        let e = r;
        while (on(e + 1, c)) e++;
        out.push(poly(roundRect(x + (c + 0.08) * m, y + (r + 0.04) * m, m * 0.84, (e - r + 0.92) * m, m * 0.42)));
        r = e;
      }
  } else out.push(poly(...edges(on, n).map((l) => (style === 'soft' ? soften(l, 0.5) : l).map(([a, b]) => [x + a * m, y + b * m] as Pt))));

  for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const [ex, ey] = [x + c * m, y + r * m];
    if (style === 'square') out.push(poly(rectPts(ex, ey, 7 * m, 7 * m), rectPts(ex + m, ey + m, 5 * m, 5 * m)), poly(rectPts(ex + 2 * m, ey + 2 * m, 3 * m, 3 * m)));
    else if (style === 'dots') out.push(poly(arcPts(ex + 3.5 * m, ey + 3.5 * m, 3.5 * m).slice(0, -1), arcPts(ex + 3.5 * m, ey + 3.5 * m, 2.5 * m).slice(0, -1)), disc(ex + 3.5 * m, ey + 3.5 * m, 1.5 * m));
    else out.push(poly(roundRect(ex, ey, 7 * m, 7 * m, 2.1 * m), roundRect(ex + m, ey + m, 5 * m, 5 * m, 1.2 * m)), poly(roundRect(ex + 2 * m, ey + 2 * m, 3 * m, 3 * m, 0.9 * m)));
  }
  return { prims: out, hole: mid * m };
}

/** Walk the outline of every group of squares, so the whole code is a few clean shapes. */
function edges(on: (r: number, c: number) => boolean, n: number): Pt[][] {
  const next = new Map<string, Pt[]>();
  const add = (a: Pt, b: Pt) => {
    const k = a.join();
    next.has(k) ? next.get(k)!.push(b) : next.set(k, [b]);
  };
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (!on(r, c)) continue;
      if (!on(r - 1, c)) add([c, r], [c + 1, r]);
      if (!on(r, c + 1)) add([c + 1, r], [c + 1, r + 1]);
      if (!on(r + 1, c)) add([c + 1, r + 1], [c, r + 1]);
      if (!on(r, c - 1)) add([c, r + 1], [c, r]);
    }
  const loops: Pt[][] = [];
  for (const [k] of next)
    while (next.get(k)?.length) {
      const start = k.split(',').map(Number) as Pt;
      const loop: Pt[] = [];
      let at = start;
      let dir: Pt = [0, 0];
      do {
        const opts = next.get(at.join())!;
        // Where two squares touch only at a corner, turn right so they stay separate.
        let i = opts.findIndex((q) => (q[0] - at[0]) * -dir[1] + (q[1] - at[1]) * dir[0] > 0);
        if (i < 0) i = 0;
        const to = opts.splice(i, 1)[0];
        const d: Pt = [to[0] - at[0], to[1] - at[1]];
        if (d[0] !== dir[0] || d[1] !== dir[1]) loop.push(at);
        dir = d;
        at = to;
      } while (at[0] !== start[0] || at[1] !== start[1]);
      loops.push(loop);
    }
  return loops;
}

function soften(l: Pt[], r: number): Pt[] {
  return l.flatMap((p, i) => {
    const a = l[(i + l.length - 1) % l.length];
    const b = l[(i + 1) % l.length];
    const near = (q: Pt): Pt => {
      const d = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
      const k = Math.min(r, d / 2) / d;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    const [s, e] = [near(a), near(b)];
    return [0, 0.25, 0.5, 0.75, 1].map((t) => [(1 - t) ** 2 * s[0] + 2 * (1 - t) * t * p[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * p[1] + t * t * e[1]] as Pt);
  });
}
