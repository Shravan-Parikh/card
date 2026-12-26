/**
 * card — what a Supremo card is: the words on it, the metal it's made from, and
 * the design it wears. Everything that draws a card starts from a CardDesign.
 */
import type { ArtChoice } from './art';
import type { FaceKey } from './lettering';
import type { LayoutKey } from './layouts';

export type Side = 'front' | 'back';
export type Finish = 'black' | 'graphite' | 'midnight' | 'forest' | 'wine' | 'silver' | 'gold' | 'rose';
export type Ink = 'silver' | 'gold' | 'rose' | 'black';
export type MarkKind = 'none' | 'supremo' | 'initials' | 'symbol' | 'logo';
export type QrStyle = 'square' | 'soft' | 'dots' | 'bars';
export type { ArtChoice, FaceKey, LayoutKey };

export interface Mark {
  kind: MarkKind;
  /** Which emblem, when kind is 'symbol'. */
  symbol: string;
  /** An uploaded logo, traced to outlines 100 units tall. */
  path: string;
  size: number;
}

export interface CardBack {
  art: ArtChoice;
  qr: boolean;
  style: QrStyle;
  /** On dark metal: true prints the code dark-on-light, which every phone reads. */
  solid: boolean;
  at: 'left' | 'center' | 'right';
  size: 'S' | 'M' | 'L';
  /** The customer's logo in the middle of the code. */
  mark: boolean;
  note: string;
}

export interface CardDesign {
  v: 2;
  /** The design this started from. */
  design: string;
  name: string;
  line: string;
  company: string;
  details: string[];
  detailsOn: Side;
  finish: Finish;
  ink: Ink;
  layout: LayoutKey;
  face: FaceKey;
  size: number;
  art: ArtChoice;
  mark: Mark;
  back: CardBack;
}

export const CARD_MM = { w: 85.6, h: 54, r: 3.2, depth: 0.8 };
export const NAME_MAX = 32;
export const LINE_MAX = 40;
export const DETAIL_MAX = 44;
export const NOTE_MAX = 24;

export const NO_ART: ArtChoice = { id: '', v: 0, flip: 0, zoom: 1, weight: 1 };
export const DEFAULT_CARD: CardDesign = {
  v: 2,
  design: 'supremo',
  name: '',
  line: '',
  company: '',
  details: ['', '', ''],
  detailsOn: 'back',
  finish: 'black',
  ink: 'silver',
  layout: 'corner',
  face: 'sans',
  size: 1,
  art: NO_ART,
  mark: { kind: 'supremo', symbol: 'crown', path: '', size: 1 },
  back: { art: NO_ART, qr: true, style: 'square', solid: true, at: 'right', size: 'M', mark: false, note: '' },
};

export interface FinishInfo {
  label: string;
  dark: boolean;
  /** The metal, and the same metal as a little gradient for swatches and flat previews. */
  base: string;
  sheen: string;
  edge: string;
  inks: Ink[];
  /** How brightly the 3D card is lit. */
  light: number;
}

export const FINISHES: Record<Finish, FinishInfo> = {
  black: { label: 'Black', dark: true, base: '#303034', sheen: 'linear-gradient(128deg,#2b2b2e,#131315 46%,#26262a 78%,#17171a)', edge: '#77787d', inks: ['silver', 'gold', 'rose'], light: 0.6 },
  graphite: { label: 'Graphite', dark: true, base: '#55575d', sheen: 'linear-gradient(128deg,#5d5f65,#3a3b40 46%,#56585e 78%,#424348)', edge: '#8d8f95', inks: ['silver', 'gold', 'rose'], light: 0.5 },
  midnight: { label: 'Midnight', dark: true, base: '#1d2c4d', sheen: 'linear-gradient(128deg,#22335a,#0f1930 46%,#1f2f52 78%,#121d38)', edge: '#5d6a86', inks: ['silver', 'gold', 'rose'], light: 0.62 },
  forest: { label: 'Forest', dark: true, base: '#1f3b30', sheen: 'linear-gradient(128deg,#24453a,#10231c 46%,#204034 78%,#142b22)', edge: '#5f7a6e', inks: ['silver', 'gold', 'rose'], light: 0.62 },
  wine: { label: 'Wine', dark: true, base: '#4a1a26', sheen: 'linear-gradient(128deg,#55202d,#2c0e16 46%,#4d1c29 78%,#35121b)', edge: '#8a5a65', inks: ['silver', 'gold', 'rose'], light: 0.62 },
  silver: { label: 'Silver', dark: false, base: '#d3d4d8', sheen: 'linear-gradient(128deg,#e9eaed,#bfc1c6 46%,#e2e3e7 78%,#c9cbd0)', edge: '#d5d6da', inks: ['black'], light: 0.34 },
  gold: { label: 'Gold', dark: false, base: '#d8b36a', sheen: 'linear-gradient(128deg,#ecd096,#c1994e 46%,#e6c888 78%,#cba65c)', edge: '#dcbb78', inks: ['black'], light: 0.4 },
  rose: { label: 'Rose', dark: false, base: '#d9a592', sheen: 'linear-gradient(128deg,#ecc4b5,#c28d7a 46%,#e6baaa 78%,#cc9a88)', edge: '#ddb0a0', inks: ['black'], light: 0.4 },
};
export const INKS: Record<Ink, { label: string; color: string }> = {
  silver: { label: 'Silver', color: '#eceef2' },
  gold: { label: 'Gold', color: '#e3bd72' },
  rose: { label: 'Rose', color: '#e6ae9a' },
  black: { label: 'Black', color: '#141416' },
};
/**
 * Phones struggle with a light code on mid-grey, and with one that also has a logo in it,
 * so those always get the solid panel.
 */
export const needsPanel = (d: Pick<CardDesign, 'finish' | 'back' | 'mark'>) => d.finish === 'graphite' || (d.back.mark && d.mark.kind !== 'none');
export const solidCode = (d: Pick<CardDesign, 'finish' | 'back' | 'mark'>) => FINISHES[d.finish].dark && (d.back.solid || needsPanel(d));
export const inkOf = (d: Pick<CardDesign, 'finish' | 'ink'>): Ink => (FINISHES[d.finish].inks.includes(d.ink) ? d.ink : FINISHES[d.finish].inks[0]);

export const initialsOf = (name: string) => {
  const w = name.replace(/^(adv|dr|mr|ms|mrs|prof|ca)\.?\s+/i, '').split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || 'S') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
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

/** A name for something in one of our lists, never one that every object has, like "constructor". */
const key = <T extends string>(k: T | undefined, otherwise: T): T => (typeof k === 'string' && !(k in {}) ? k : otherwise);

/** Accepts anything ever saved, including cards from before designs existed, and fills in the rest. */
export function readCard(raw: unknown): CardDesign | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<CardDesign> & { lettering?: string; qr?: boolean };
  if (c.v !== 2)
    return {
      ...DEFAULT_CARD,
      name: c.name || '',
      line: c.line || '',
      finish: c.finish === 'silver' ? 'silver' : 'black',
      ink: c.finish === 'silver' ? 'black' : 'silver',
      face: c.lettering === 'dot' ? 'dot' : 'sans',
      back: { ...DEFAULT_CARD.back, qr: c.qr !== false },
    };
  return {
    ...DEFAULT_CARD,
    ...c,
    finish: c.finish && Object.keys(FINISHES).includes(c.finish) ? c.finish : 'black',
    layout: key(c.layout, 'corner'),
    face: key(c.face, 'sans'),
    details: [0, 1, 2].map((i) => c.details?.[i] || ''),
    art: { ...NO_ART, ...c.art, id: key(c.art?.id, '') },
    mark: { ...DEFAULT_CARD.mark, ...c.mark, symbol: key(c.mark?.symbol, 'crown') },
    back: { ...DEFAULT_CARD.back, ...c.back, art: { ...NO_ART, ...c.back?.art, id: key(c.back?.art?.id, '') } },
  };
}

// --- Kept on this device until the visitor has an account ---------------------

const KEY = 'supremo_card';

export function loadCard(): CardDesign | null {
  try {
    return readCard(JSON.parse(window.localStorage.getItem(KEY) || 'null'));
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

export const cardLabel = (d: CardDesign, side: Side) =>
  `${FINISHES[d.finish].label} metal card, ${side}, ${side === 'front' ? `engraved ${d.name || 'Your name'}` : d.back.qr ? 'with a QR code' : 'plain'}`;
