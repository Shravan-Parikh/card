import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { SITE_URL } from '@/lib/api';
import { readCard } from '@/lib/card';
import { readFontsWith } from '@/lib/card/lettering';
import { printPdf } from '@/lib/card/print';

export const runtime = 'nodejs';

readFontsWith(async (file) => {
  const b = await readFile(path.join(process.cwd(), 'public', 'fonts', `${file}.woff`));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
});

/** A card design in, its print-ready PDF out. The API calls this when an order is placed. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 200_000) return new Response('Too large', { status: 413 });
  try {
    const { design, url, number, quantity } = JSON.parse(raw);
    const card = readCard(design);
    // Only ever draws links to this site, so it can't be used to make codes for anywhere else.
    if (!card || typeof url !== 'string' || url.length > 300 || !url.startsWith(`${SITE_URL}/`)) return new Response('Bad request', { status: 400 });
    const pdf = await printPdf({ design: card, url, number: String(number || '').slice(0, 20), quantity: Number(quantity) || 1 });
    return new Response(pdf, { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('print', e);
    return new Response('Couldn’t draw that card', { status: 422 });
  }
}
