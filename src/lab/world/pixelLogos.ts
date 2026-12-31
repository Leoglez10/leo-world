import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three';
import { photo } from '../core/shading';

export type LanguageLogo = 'java' | 'js' | 'ts' | 'py';

const PALETTE: Record<string, string> = {
  '.': '#161b33',
  'w': '#f4f6fc',
  'd': '#1a1d2e',
  'b': '#3b7dd8',
  'c': '#69a8f5',
  'y': '#f2cf4a',
  'o': '#f08a3c',
  'r': '#d8503f',
};

/** 16x16 pixel-art grids for programming-language logos shared by the outdoor arcade and indoor room. */
const ART: Record<LanguageLogo, string[]> = {
  java: [
    '................',
    '........o.......',
    '.......o..r.....',
    '........o.r.....',
    '.......r..o.....',
    '................',
    '....cccccccc....',
    '....cwwwwwwcc...',
    '....cwwwwwwc.c..',
    '....cwwwwwwc.c..',
    '....cwwwwwwcc...',
    '....bbbbbbbb....',
    '.....bbbbbb.....',
    '...oooooooooo...',
    '....rrrrrrrr....',
    '................',
  ],
  js: [
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyddyyddddyy',
    'yyyyyyddydyyyyyy',
    'yyyyyyddydyyyyyy',
    'yyyyyyddyydddyyy',
    'yyyyyyddyyyyydyy',
    'yyyddydyydyyyydy',
    'yyyydddyyyddddyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
    'yyyyyyyyyyyyyyyy',
  ],
  ts: [
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbwwwwwwbbwwwwbb',
    'bbbbwwbbbwwbbbbb',
    'bbbbwwbbbwwbbbbb',
    'bbbbwwbbbbwwwbbb',
    'bbbbwwbbbbbbwwbb',
    'bbbbwwbbbwwbwwbb',
    'bbbbwwbbbbwwwbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
  ],
  py: [
    '................',
    '.....bbbbbb.....',
    '....bbbbbbbb....',
    '....bbwbbbbb....',
    '....bbbbbbbb....',
    '........bbbb....',
    '..bbbbbbbbbb.yy.',
    '.bbbbbbbbbb.yyy.',
    '.bbbbbb....yyyy.',
    '.bbbbb.yyyyyyyy.',
    '..bbb.yyyyyyyy..',
    '......yyyy......',
    '.....yyyyyyyy...',
    '.....yyyyyywy...',
    '......yyyyyy....',
    '................',
  ],
};

const cache = new Map<LanguageLogo, ReturnType<typeof photo>>();

/** Returns an unlit crisp pixel-art material for a language logo, cached across Planet and Room. */
export function languageLogoMaterial(id: LanguageLogo) {
  const existing = cache.get(id);
  if (existing) return existing;
  const rows = ART[id];
  const size = rows.length;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      ctx.fillStyle = PALETTE[row[x]!] ?? '#161b33';
      ctx.fillRect(x, y, 1, 1);
    }
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  const material = photo(texture);
  cache.set(id, material);
  return material;
}
