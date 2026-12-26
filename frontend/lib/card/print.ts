/**
 * print.ts — the files a printer works from, made from the same shapes as the
 * preview. Everything is outlines: no fonts to install and nothing to go blurry.
 *
 * The PDF has three pages: the front, the back, and a sheet with the metal, the
 * colour and the link for the chip. On the first two, solid black is where
 * colour (or the laser) goes and white is bare metal.
 */
import { CARD_MM, FINISHES, INKS, inkOf, type CardDesign, type Side } from './index';
import { composeFace } from './compose';
import { BLEED, H, W, circleCmds, line, poly, roundRect, type Cmd, type Prim } from './geometry';
import { loadFace, loadFaces, setText } from './lettering';
import { toPaths } from './render';

const PT = 72 / 25.4;
/** Room round the card for the bleed and crop marks. */
const EDGE = 8;
const n = (v: number) => String(Math.round(v * 1000) / 1000);
/** Artwork lines to a hundredth of a millimetre, finer than any printer, which keeps the file small. */
const n2 = (v: number) => String(Math.round(v * 100) / 100);

export interface PrintJob {
  design: CardDesign;
  /** What the chip and the QR code open. */
  url: string;
  number?: string;
  quantity?: number;
}

const cmdsOf = (p: Prim): Cmd[] =>
  p.k === 'shape' ? p.c : p.k === 'dot' ? circleCmds(p.x, p.y, p.r) : [...p.p.map(([x, y], i) => [i ? 'L' : 'M', x, y] as Cmd), ...(p.closed ? [['Z'] as Cmd] : [])];

/** Shapes → PDF drawing instructions. `ink` and `base` are colour-setting operators. */
function ops(prims: Prim[], ink: [string, string] = ['0 0 0 1 k', '0 0 0 1 K'], base: [string, string] = ['0 0 0 0 k', '0 0 0 0 K']) {
  const out: string[] = ['1 J 1 j'];
  let set = '';
  for (const p of prims) {
    const [fill, stroke] = p.k === 'shape' && p.tone === 'base' ? base : ink;
    const w = p.k === 'dot' ? 0 : p.w || 0;
    const want = w ? `${stroke} ${n(w)} w` : fill;
    if (want !== set) out.push((set = want));
    for (const c of cmdsOf(p)) out.push(c[0] === 'Z' ? 'h' : `${(c.slice(1) as number[]).map(p.k === 'line' ? n2 : n).join(' ')} ${c[0].toLowerCase()}`);
    out.push(w ? 'S' : p.k === 'shape' && p.eo ? 'f*' : 'f');
  }
  return out.join('\n');
}
const rgb = (hex: string): [string, string] => {
  const v = [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
  return [`${v} rg`, `${v} RG`];
};
/** Work in millimetres from the top left, like the rest of the site. */
const place = (x: number, y: number, pageH: number, k = 1) => `${n(PT * k)} 0 0 ${n(-PT * k)} ${n(x * PT)} ${n((pageH - y) * PT)} cm`;

function cropMarks(): Prim[] {
  const out: Prim[] = [];
  for (const x of [0, W]) for (const [a, b] of [[-EDGE + 1, -BLEED - 1], [H + BLEED + 1, H + EDGE - 1]]) out.push(line([[x, a], [x, b]], 0.09));
  for (const y of [0, H]) for (const [a, b] of [[-EDGE + 1, -BLEED - 1], [W + BLEED + 1, W + EDGE - 1]]) out.push(line([[a, y], [b, y]], 0.09));
  return out;
}

function facePage(prims: Prim[]) {
  const pw = W + EDGE * 2;
  const ph = H + EDGE * 2;
  const box = (m: number) => `[${[EDGE - m, EDGE - m, EDGE + W + m, EDGE + H + m].map((v) => n(v * PT)).join(' ')}]`;
  return {
    boxes: `/MediaBox [0 0 ${n(pw * PT)} ${n(ph * PT)}] /BleedBox ${box(BLEED)} /TrimBox ${box(0)}`,
    body: `q ${place(EDGE, EDGE, ph)}\nq ${n(-BLEED)} ${n(-BLEED)} ${n(W + BLEED * 2)} ${n(H + BLEED * 2)} re W n\n${ops(prims)}\nQ\n${ops(cropMarks())}\nQ`,
  };
}

function sheetPage({ design: d, url, number, quantity = 1 }: PrintJob, faces: Record<Side, Prim[]>) {
  const pw = 210;
  const ph = 148;
  const f = FINISHES[d.finish];
  const ink = INKS[inkOf(d)];
  const words: Prim[] = [];
  const text = (s: string, x: number, y: number, cap: number, max = 180) => words.push(...setText(s, { cap, face: 'sans', max }).draw(x, y));
  text(number ? `Supremo order ${number}` : 'Supremo card', 14, 20, 4.4);
  const rows: [string, string][] = [
    ['Metal', f.label],
    ['Colour', `${ink.label}, one colour, both sides`],
    ['Quantity', String(quantity)],
    ['Size', `${CARD_MM.w} × ${CARD_MM.h} mm, corners ${CARD_MM.r} mm, ${CARD_MM.depth} mm thick, ${BLEED} mm bleed`],
    ['Name', d.name],
    ['Chip opens', url.replace('src=qr', 'src=nfc')],
    ['QR opens', d.back.qr ? url : 'No QR on this card'],
  ];
  rows.forEach(([k, v], i) => {
    text(k, 14, 98 + i * 6.2, 1.9);
    text(v, 42, 98 + i * 6.2, 1.9, 150);
  });
  text('Pages 1 and 2: black is colour, white is bare metal. Everything is outlined.', 14, 143, 1.6);
  const show = (side: Side, x: number) =>
    `q ${place(x, 28, ph)}\n${ops([poly(roundRect(0, 0, W, H, CARD_MM.r))], rgb(f.base))}\nq 0 0 ${n(W)} ${n(H)} re W n\n${ops(faces[side], rgb(ink.color), rgb(f.base))}\nQ\nQ`;
  return {
    boxes: `/MediaBox [0 0 ${n(pw * PT)} ${n(ph * PT)}]`,
    body: `${show('front', 14)}\n${show('back', 14 + W + 9)}\nq ${place(0, 0, ph)}\n${ops(words, rgb('#111113'))}\nQ`,
  };
}

const bytes = (s: string) => {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
  return out;
};
async function squeeze(data: Uint8Array) {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
/** PDF text that survives any alphabet. */
const pdfText = (s: string) => `<FEFF${Array.from(s, (c) => c.split('').map((u) => u.charCodeAt(0).toString(16).padStart(4, '0')).join('')).join('').toUpperCase()}>`;

/** The whole job as one PDF, ready to send. */
export async function printPdf(job: PrintJob): Promise<Blob> {
  await Promise.all([loadFaces(job.design.face), loadFace('sans')]);
  const faces = { front: composeFace(job.design, 'front', job.url), back: composeFace(job.design, 'back', job.url) };
  const pages = [facePage(faces.front), facePage(faces.back), sheetPage(job, faces)];

  const parts: Uint8Array[] = [];
  const at: number[] = [];
  let size = 0;
  const put = (b: Uint8Array | string) => {
    const u = typeof b === 'string' ? bytes(b) : b;
    parts.push(u);
    size += u.length;
  };
  const obj = (id: number, head: string, stream?: Uint8Array) => {
    at[id] = size;
    put(`${id} 0 obj\n${head}\n`);
    if (stream) {
      put('stream\n');
      put(stream);
      put('\nendstream\n');
    }
    put('endobj\n');
  };
  put('%PDF-1.6\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`);
  obj(3, `<< /Title ${pdfText(`${job.number || 'Supremo card'} ${job.design.name}`)} /Subject ${pdfText(job.url)} /Creator ${pdfText('Supremo')} >>`);
  for (const [i, p] of pages.entries()) {
    const z = await squeeze(bytes(p.body));
    obj(4 + i * 2, `<< /Type /Page /Parent 2 0 R ${p.boxes} /Resources << >> /Contents ${5 + i * 2} 0 R >>`);
    obj(5 + i * 2, `<< /Length ${z.length} /Filter /FlateDecode >>`, z);
  }
  const start = size;
  const count = 4 + pages.length * 2;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

/** One side as an SVG at real size, for laser engravers. Includes the bleed. */
export async function printSvg({ design, url }: PrintJob, side: Side): Promise<Blob> {
  await loadFaces(design.face);
  const b = BLEED;
  const body = toPaths(composeFace(design, side, url))
    .map((g) => {
      const c = g.tone === 'ink' ? '#000' : '#fff';
      return g.w ? `<path d="${g.d}" fill="none" stroke="${c}" stroke-width="${n(g.w)}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${g.d}" fill="${c}"${g.eo ? ' fill-rule="evenodd"' : ''}/>`;
    })
    .join('\n');
  return new Blob(
    [`<svg xmlns="http://www.w3.org/2000/svg" width="${W + b * 2}mm" height="${H + b * 2}mm" viewBox="${-b} ${-b} ${W + b * 2} ${H + b * 2}">\n<clipPath id="bleed"><rect x="${-b}" y="${-b}" width="${W + b * 2}" height="${H + b * 2}"/></clipPath>\n<g clip-path="url(#bleed)">\n${body}\n</g>\n</svg>\n`],
    { type: 'image/svg+xml' },
  );
}

export function saveFile(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
