/**
 * The Supremo mark and wordmark as plain path data, so the site, the favicon
 * and the engraving on the card are all drawn from one source.
 *
 * Mark: an S made of two parallel lines that trade places in the middle.
 * Everything sits on circles of radius 7 and 15, stroke 5, in a 64 box.
 */
export const MARK_VIEWBOX = 64;
export const MARK_STROKE = 5;
export const MARK_PATHS = [
  'M47 21A15 15 0 1 0 32 36A7 7 0 1 1 25 43',
  'M39 21A7 7 0 1 0 32 28A15 15 0 1 1 17 43',
];

export const WORD_STROKE = 4.6;
/** Letters, already positioned. x-height is 28, baseline at y=14. */
const LETTERS: [string, number][] = [
  ['M14 -7A7 7 0 0 0 7 -14A7 7 0 0 0 7 0A7 7 0 0 1 7 14A7 7 0 0 1 0 7', 0],
  ['M0 -16.3V2A12 12 0 0 0 24 2V-16.3', 23],
  ['M0 -16.3V28M28 0A14 14 0 1 1 0 0A14 14 0 1 1 28 0', 57.5],
  ['M0 -16.3V16.3M0 0A14 14 0 0 1 12 -14', 95.5],
  ['M0 0H28A14 14 0 1 0 23.5 10.3', 111.5],
  ['M0 16.3V-16.3M0 -4A10 10 0 0 1 20 -4V16.3M20 -4A10 10 0 0 1 40 -4V16.3', 149.5],
  ['M28 0A14 14 0 1 1 0 0A14 14 0 1 1 28 0', 198.5],
];
export const WORD_LETTERS = LETTERS.map(([d, x]) => ({ d, x }));
export const WORD_BOX = { x: -2.5, y: -16.5, w: 231.5, h: 45 };
