import type { ButtonShape, FontKey, Theme } from './types';

type Palette = Omit<Theme, 'font' | 'buttonShape' | 'preset'>;

export const PRESETS: Record<string, { label: string } & Palette> = {
  graphite: { label: 'Black metal', bg: '#0b0b0c', surface: '#19191b', text: '#f0f1f3', muted: '#9a9ba3', accent: '#e4e5e9', accentText: '#0b0b0c' },
  silver: { label: 'Silver', bg: '#e2e3e7', surface: '#f1f2f4', text: '#0e0e10', muted: '#5c5d65', accent: '#0e0e10', accentText: '#f1f2f4' },
  noir: { label: 'Black & gold', bg: '#0b0b0c', surface: '#161618', text: '#f5f1e8', muted: '#a19d94', accent: '#d4af37', accentText: '#0b0b0c' },
  ivory: { label: 'Ivory', bg: '#f7f4ee', surface: '#ffffff', text: '#1c1a17', muted: '#6f6a61', accent: '#1c1a17', accentText: '#f7f4ee' },
  midnight: { label: 'Midnight', bg: '#0b1220', surface: '#121b2e', text: '#e7ecf5', muted: '#8d99b0', accent: '#6ea8fe', accentText: '#0b1220' },
  forest: { label: 'Forest', bg: '#0f1a14', surface: '#16241c', text: '#eef3ee', muted: '#9bb0a2', accent: '#8fd19e', accentText: '#0f1a14' },
  blush: { label: 'Blush', bg: '#fbf1ef', surface: '#ffffff', text: '#3a2523', muted: '#8a6d69', accent: '#c8675a', accentText: '#ffffff' },
  mono: { label: 'Mono', bg: '#ffffff', surface: '#f4f4f5', text: '#09090b', muted: '#71717a', accent: '#09090b', accentText: '#ffffff' },
};

export const FONTS: Record<FontKey, { label: string; css: string }> = {
  inter: { label: 'Inter', css: 'var(--font-inter), system-ui, sans-serif' },
  playfair: { label: 'Playfair', css: 'var(--font-playfair), Georgia, serif' },
  grotesk: { label: 'Space Grotesk', css: 'var(--font-grotesk), system-ui, sans-serif' },
  cormorant: { label: 'Cormorant', css: 'var(--font-cormorant), Georgia, serif' },
  dmsans: { label: 'DM Sans', css: 'var(--font-dmsans), system-ui, sans-serif' },
  manrope: { label: 'Manrope', css: 'var(--font-manrope), system-ui, sans-serif' },
};

export const SHAPES: Record<ButtonShape, { label: string; radius: string; field: string; panel: string }> = {
  square: { label: 'Square', radius: '4px', field: '4px', panel: '8px' },
  rounded: { label: 'Rounded', radius: '14px', field: '14px', panel: '20px' },
  pill: { label: 'Pill', radius: '999px', field: '16px', panel: '24px' },
};

export function applyPreset(theme: Theme, key: string): Theme {
  const { label: _label, ...palette } = PRESETS[key];
  return { ...theme, ...palette, preset: key };
}
