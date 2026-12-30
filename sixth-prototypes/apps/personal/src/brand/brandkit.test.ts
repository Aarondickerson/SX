import { contrastRatio } from '@px/design-system';
import { DEFAULT_KIT, PRESETS, checkKit, kitCss, kitVariables } from './brandkit';

describe('brand kits', () => {
  it('every preset passes the accessibility check', () => {
    for (const p of PRESETS) expect(checkKit(p), p.name).toMatchObject({ ok: true });
  });

  it('a low-contrast primary is blocked, and the suggested fix passes', () => {
    const bad = { ...DEFAULT_KIT, primary: '#9CC3FF' };
    const c = checkKit(bad);
    expect(c.ok).toBe(false);
    expect(c.fixes.primary).toBeDefined();
    expect(checkKit({ ...bad, ...c.fixes }).ok).toBe(true);
    expect(contrastRatio(c.fixes.primary!, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('never touches status colours or the Sixth dot', () => {
    const v = kitVariables(PRESETS[2]);
    const keys = [...Object.keys(v.light), ...Object.keys(v.dark)];
    expect(keys.some((k) => /good|warn|bad|sixth-dot|--ink/.test(k))).toBe(false);
    expect(kitCss(PRESETS[2], '#kit-preview')).toContain('#kit-preview');
  });
});
