import { checkAccent, contrastRatio, hexToRgb, meetsAA } from './contrast';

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

  it('refuses a pale brand accent and says why', () => {
    const r = checkAccent('#9DB8FF', 'light');
    expect(r.ok).toBe(false);
    expect(r.problems.length).toBeGreaterThan(0);
  });
});
