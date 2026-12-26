/**
 * card.js — the shape of a card design as we're willing to store and print it.
 * Mirrors CardDesign in frontend/lib/card/index.ts. An unknown pattern, layout or
 * typeface is harmless: the drawing code falls back to a plain one.
 */
const FINISHES = ['black', 'graphite', 'midnight', 'forest', 'wine', 'silver', 'gold', 'rose'];
const INKS = ['silver', 'gold', 'rose', 'black'];

/** One line of printable text. */
const text = (v, max) => Array.from(String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ')).slice(0, max).join('');
/** Names a pattern, layout and so on. Never a word every JavaScript object already answers to, like "constructor". */
const key = (v, fallback = '') => (/^[\w-]{1,40}$/.test(String(v ?? '')) && !(String(v) in {}) ? String(v) : fallback);
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);
const num = (v, min, max, fallback) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);

const LOGO_MAX = 50_000;
/** Straight-line outlines only, exactly what the logo tracer writes. */
const logo = (v) => (typeof v === 'string' && v.length <= LOGO_MAX && /^[MLZ\d .-]*$/.test(v) ? v : '');

const cleanArt = (a) => ({
  id: key(a?.id),
  v: Math.trunc(num(a?.v, 0, 99, 0)),
  flip: Math.trunc(num(a?.flip, 0, 3, 0)),
  zoom: num(a?.zoom, 0.3, 4, 1),
  weight: num(a?.weight, 0.3, 4, 1),
});

/** Null until they've been to the designer. */
export function cleanCard(c) {
  if (!c || typeof c !== 'object') return null;
  // Saved by a page that was open before designs existed.
  if (c.v !== 2) {
    return {
      name: text(c.name, 32),
      line: text(c.line, 40),
      finish: oneOf(c.finish, ['black', 'silver'], 'black'),
      lettering: oneOf(c.lettering, ['plain', 'dot'], 'plain'),
      qr: c.qr !== false,
    };
  }
  const b = c.back || {};
  return {
    v: 2,
    design: key(c.design, 'supremo'),
    name: text(c.name, 32),
    line: text(c.line, 40),
    company: text(c.company, 40),
    details: [0, 1, 2].map((i) => text(c.details?.[i], 44)),
    detailsOn: oneOf(c.detailsOn, ['front', 'back'], 'back'),
    finish: oneOf(c.finish, FINISHES, 'black'),
    ink: oneOf(c.ink, INKS, 'silver'),
    layout: key(c.layout, 'corner'),
    face: key(c.face, 'sans'),
    size: num(c.size, 0.5, 2, 1),
    art: cleanArt(c.art),
    mark: {
      kind: oneOf(c.mark?.kind, ['none', 'supremo', 'initials', 'symbol', 'logo'], 'none'),
      symbol: key(c.mark?.symbol, 'crown'),
      path: logo(c.mark?.path),
      size: num(c.mark?.size, 0.3, 3, 1),
    },
    back: {
      art: cleanArt(b.art),
      qr: b.qr !== false,
      style: oneOf(b.style, ['square', 'soft', 'dots', 'bars'], 'square'),
      solid: b.solid !== false,
      at: oneOf(b.at, ['left', 'center', 'right'], 'right'),
      size: oneOf(b.size, ['S', 'M', 'L'], 'M'),
      mark: Boolean(b.mark),
      note: text(b.note, 24),
    },
  };
}
