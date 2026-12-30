import type { CSSProperties } from 'react';
import { accentStyle, checkAccent, contrastRatio, hexToRgb, rgbToHex, type AccentSet, type Rgb } from '@px/design-system';
import type { BrandKit, FontChoice } from '../data/types';

/**
 * Governed personal brand kits (P04-D03, P05-D05). A kit may change the
 * primary (buttons, links, active nav), secondary (tinted surfaces) and accent
 * (markers and highlights) colours, fonts and Sixth's tone. Ink, surfaces,
 * status colours and the Sixth dot are never skinnable.
 */
export const DEFAULT_KIT: BrandKit = {
  presetId: 'sixth',
  name: 'Sixth default',
  primary: '#1D4ED8',
  secondary: '#EAF0FF',
  accent: '#1D4ED8',
  heading: 'geist',
  body: 'geist',
  tone: 'calm',
};

export const PRESETS: BrandKit[] = [
  DEFAULT_KIT,
  { presetId: 'sage', name: 'Sage', primary: '#2F6B4F', secondary: '#E7F1EA', accent: '#3E8A66', heading: 'humanist', body: 'geist', tone: 'warm' },
  { presetId: 'clay', name: 'Clay', primary: '#A2462A', secondary: '#F7EAE3', accent: '#C0602F', heading: 'serif', body: 'geist', tone: 'warm' },
  { presetId: 'plum', name: 'Plum', primary: '#6B3FA0', secondary: '#F1EAF8', accent: '#8A5CC2', heading: 'geist', body: 'geist', tone: 'calm' },
  { presetId: 'ink', name: 'Ink', primary: '#2B2B33', secondary: '#ECECE8', accent: '#4A4A55', heading: 'mono', body: 'geist', tone: 'direct' },
];

export const FONT_STACK: Record<FontChoice, string> = {
  geist: "'Geist', 'IBM Plex Sans', system-ui, sans-serif",
  humanist: "'Avenir Next', 'Segoe UI', 'Helvetica Neue', system-ui, sans-serif",
  serif: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
  mono: "'Geist Mono', ui-monospace, monospace",
};

export const FONT_LABEL: Record<FontChoice, string> = {
  geist: 'Geist (Sixth)',
  humanist: 'Humanist sans (system)',
  serif: 'Serif (system)',
  mono: 'Geist Mono',
};

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h / 6, s, l];
}

function fromHsl([h, s, l]: [number, number, number]): Rgb {
  if (s === 0) return [l, l, l].map((v) => Math.round(v * 255)) as Rgb;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map((v) => Math.round(v * 255)) as Rgb;
}

/**
 * Darkens (light theme) or lightens (dark theme) until the colour reads 4.5:1
 * as text, keeping its hue and saturation so a salmon stays a warm orange.
 */
export function nearestAccessible(hex: string, theme: 'light' | 'dark'): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return theme === 'light' ? DEFAULT_KIT.primary : '#6FA8FF';
  const [h, s, l] = toHsl(rgb);
  for (let step = 0; step <= 100; step++) {
    const next = theme === 'light' ? l - step * 0.01 : l + step * 0.01;
    if (next < 0 || next > 1) break;
    const c = rgbToHex(fromHsl([h, s, next]));
    if (checkAccent(c, theme).ok) return c;
  }
  return theme === 'light' ? DEFAULT_KIT.primary : '#6FA8FF';
}

export interface KitCheck {
  ok: boolean;
  problems: string[];
  /** Suggested replacements that pass, keyed by field. */
  fixes: Partial<Record<'primary' | 'secondary' | 'accent', string>>;
}

/** Accessibility safeguards: a kit can only be saved when every colour meets WCAG AA in its role. */
export function checkKit(kit: BrandKit): KitCheck {
  const problems: string[] = [];
  const fixes: KitCheck['fixes'] = {};
  const p = checkAccent(kit.primary, 'light');
  if (!p.ok) {
    problems.push(`Primary: ${p.problems.join(' ')}`);
    fixes.primary = nearestAccessible(kit.primary, 'light');
  }
  const a = contrastRatio(kit.accent, '#FFFFFF');
  if (a < 3) {
    problems.push(`Accent markers read ${a}:1 on white; they need 3:1 to be seen.`);
    fixes.accent = nearestAccessible(kit.accent, 'light');
  }
  const s = contrastRatio('#101013', kit.secondary);
  if (s < 7) {
    problems.push(`Text on the secondary tint reads ${s}:1; it needs 7:1 because body text sits on it.`);
    fixes.secondary = rgbToHex(mix(hexToRgb(kit.secondary) ?? [255, 255, 255], [255, 255, 255], 0.6));
  }
  if (!hexToRgb(kit.primary) || !hexToRgb(kit.secondary) || !hexToRgb(kit.accent)) problems.push('Colours must be hex values like #1D4ED8.');
  return { ok: problems.length === 0, problems, fixes };
}

const triplet = (hex: string) => (hexToRgb(hex) ?? [0, 0, 0]).join(' ');

/** The kit's skinnable accent group, light and dark, in the shared design-system shape. */
export function kitAccent(kit: BrandKit): AccentSet {
  const primary = hexToRgb(kit.primary) ?? [29, 78, 216];
  const darkSolid = rgbToHex(mix(primary, [255, 255, 255], 0.08));
  return {
    accent: kit.primary,
    solid: kit.primary,
    hover: rgbToHex(mix(primary, [0, 0, 0], 0.18)),
    subtle: kit.secondary,
    dark: {
      accent: nearestAccessible(rgbToHex(mix(primary, [255, 255, 255], 0.35)), 'dark'),
      solid: contrastRatio('#FFFFFF', darkSolid) >= 4.5 ? darkSolid : kit.primary,
      hover: kit.primary,
      subtle: rgbToHex(mix(hexToRgb(kit.secondary) ?? [234, 240, 255], [18, 18, 20], 0.86)),
    },
  };
}

const asVars = (style: CSSProperties) => style as Record<string, string>;

/** CSS custom properties for a kit, per theme. Dark values are derived so they stay readable. */
export function kitVariables(kit: BrandKit): { light: Record<string, string>; dark: Record<string, string>; fonts: Record<string, string> } {
  const set = kitAccent(kit);
  return {
    light: { ...asVars(accentStyle(set, 'light')), '--px-highlight': triplet(kit.accent) },
    dark: { ...asVars(accentStyle(set, 'dark')), '--px-highlight': triplet(nearestAccessible(kit.accent, 'dark')) },
    fonts: { '--px-font-heading': FONT_STACK[kit.heading], '--px-font-body': FONT_STACK[kit.body] },
  };
}

const block = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}: ${v};`)
    .join(' ');

/** Stylesheet text for a kit, optionally scoped to a preview container. */
export function kitCss(kit: BrandKit, scope?: string): string {
  const v = kitVariables(kit);
  if (scope) {
    return `${scope}{${block(v.light)} ${block(v.fonts)}} html[data-theme='dark'] ${scope}{${block(v.dark)}}`;
  }
  return `html[data-theme='light']{${block(v.light)}} html[data-theme='dark']{${block(v.dark)}} html{${block(v.fonts)}}`;
}

export function sameKit(a: BrandKit, b: BrandKit): boolean {
  return (['primary', 'secondary', 'accent', 'heading', 'body', 'tone'] as const).every((k) => a[k] === b[k]);
}
