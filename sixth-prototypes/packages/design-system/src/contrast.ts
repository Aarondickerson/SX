/** WCAG 2.2 relative-luminance contrast helpers, used by brand-kit and tenant-branding guards. */

export type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string | Rgb, b: string | Rgb): number {
  const ra = typeof a === 'string' ? hexToRgb(a) : a;
  const rb = typeof b === 'string' ? hexToRgb(b) : b;
  if (!ra || !rb) return 1;
  const la = luminance(ra);
  const lb = luminance(rb);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

/** Normal text 4.5:1, large text and UI boundaries 3:1. */
export function meetsAA(ratio: number, kind: 'text' | 'large' | 'ui' = 'text'): boolean {
  return ratio >= (kind === 'text' ? 4.5 : 3);
}

export const SURFACES = {
  light: { bg: '#F6F6F2', surface: '#FFFFFF' },
  dark: { bg: '#121214', surface: '#1C1C1F' },
} as const;

export interface AccentCheck {
  ok: boolean;
  /** Accent as link/text on each surface of the theme. */
  onSurface: number;
  onBg: number;
  /** White label on the accent as a solid fill. */
  onSolid: number;
  problems: string[];
}

/**
 * Checks a candidate accent for one theme: as text on bg and surface, and as a
 * solid fill under white text. Used to refuse brand colours that break AA.
 */
export function checkAccent(hex: string, theme: 'light' | 'dark'): AccentCheck {
  const s = SURFACES[theme];
  const onSurface = contrastRatio(hex, s.surface);
  const onBg = contrastRatio(hex, s.bg);
  const onSolid = contrastRatio('#FFFFFF', hex);
  const problems: string[] = [];
  if (!meetsAA(onSurface) || !meetsAA(onBg))
    problems.push(`As text it reads ${Math.min(onSurface, onBg)}:1 on the ${theme} background; it needs 4.5:1.`);
  if (theme === 'light' && !meetsAA(onSolid))
    problems.push(`White text on it reads ${onSolid}:1; buttons need 4.5:1.`);
  return { ok: problems.length === 0, onSurface, onBg, onSolid, problems };
}

/** "29 78 216" triplet for a CSS custom property. */
export function toTriplet(hex: string): string | null {
  const rgb = hexToRgb(hex);
  return rgb ? rgb.join(' ') : null;
}
