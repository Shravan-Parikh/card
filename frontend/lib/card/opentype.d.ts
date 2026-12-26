declare module 'opentype.js' {
  export interface Glyph {
    index: number;
    advanceWidth: number;
    getPath(x: number, y: number, size: number): { commands: { type: string; x: number; y: number; x1: number; y1: number; x2: number; y2: number }[] };
  }
  export interface Font {
    unitsPerEm: number;
    charToGlyphIndex(c: string): number;
    charToGlyph(c: string): Glyph;
    stringToGlyphs(s: string, options?: { features?: { liga?: boolean; rlig?: boolean } }): Glyph[];
    getKerningValue(a: Glyph, b: Glyph): number;
  }
  export function parse(buffer: ArrayBuffer): Font;
}
