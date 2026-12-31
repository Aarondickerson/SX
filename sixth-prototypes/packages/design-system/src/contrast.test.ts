import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkAccent, contrastRatio, hexToRgb, meetsAA } from './contrast';

const tokens = readFileSync(join(__dirname, 'tokens.css'), 'utf8');
function themeColour(theme: 'light' | 'dark', name: string): string {
  const block = tokens.slice(tokens.indexOf(`[data-theme='${theme}']`));
  const m = block.match(new RegExp(`--${name}:\\s*(\\d+) (\\d+) (\\d+);`));
  if (!m) throw new Error(`--${name} missing in ${theme}`);
  return `#${m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
}

const aa = (fg: string, bg: string) => meetsAA(contrastRatio(fg, bg));

describe('contrast', () => {
  it('parses hex', () => {
    expect(hexToRgb('#1D4ED8')).toEqual([29, 78, 216]);
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
    expect(hexToRgb('blue')).toBeNull();
  });

  it('computes WCAG ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
  });

  it('the Figma tokens meet AA for text in both themes', () => {
    expect(aa('#101013', '#F6F6F2')).toBe(true);
    expect(aa('#6A6A70', '#FFFFFF')).toBe(true);
    expect(aa('#F2F2EE', '#121214')).toBe(true);
    expect(aa('#9A9AA0', '#1C1C1F')).toBe(true);
    expect(checkAccent('#1D4ED8', 'light').ok).toBe(true);
    expect(checkAccent('#6FA8FF', 'dark').ok).toBe(true);
  });

  it('form-control boundaries meet 3:1 against every adjacent background in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const border = themeColour(theme, 'control-border');
      for (const bg of ['bg', 'surface', 'elevated']) expect(contrastRatio(border, themeColour(theme, bg)), `${theme} control-border on ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('line-strong stays the divider tone and is not reused as a control boundary', () => {
    expect(themeColour('light', 'line-strong')).toBe('#c9c9c4');
    expect(themeColour('dark', 'line-strong')).toBe('#3c3c44');
  });

  it('refuses a pale brand accent and says why', () => {
    const r = checkAccent('#9DB8FF', 'light');
    expect(r.ok).toBe(false);
    expect(r.problems.length).toBeGreaterThan(0);
  });
});
