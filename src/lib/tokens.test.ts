import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

function skin(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('}', start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}

function resolveVar(vars: Record<string, string>, name: string): string {
  let value = vars[name];
  for (let alias = value?.match(/^var\(--([\w-]+)\)$/); alias; alias = value.match(/^var\(--([\w-]+)\)$/)) {
    value = vars[alias[1]];
  }
  return value;
}

const hex = (triplet: string) =>
  '#' + triplet.split(/\s+/).map((n) => Number(n).toString(16).padStart(2, '0').toUpperCase()).join('');

function contrast(a: string, b: string): number {
  const lum = (t: string) => {
    const [r, g, bl] = t.split(/\s+/).map((n) => {
      const c = Number(n) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const dark = skin(':root,\n  .theme-wfd');
const light = skin('.theme-sx');

describe('Sixth design tokens', () => {
  it.each([
    ['dark', dark, { accent: '#6FA8FF', 'accent-solid': '#2563EB', 'accent-subtle': '#16233F' }],
    ['light', light, { accent: '#1D4ED8', 'accent-solid': '#1D4ED8', 'accent-subtle': '#EAF0FF', 'accent-hover': '#1E40AF' }],
  ])('re-points the %s accent to signature blue, with plum aliases following it', (_, vars, expected) => {
    for (const [name, value] of Object.entries(expected)) expect(hex(resolveVar(vars, name))).toBe(value);
    expect(resolveVar(vars, 'plum')).toBe(resolveVar(vars, 'accent-solid'));
    expect(resolveVar(vars, 'plum-bright')).toBe(resolveVar(vars, 'accent'));
    expect(resolveVar(vars, 'plum-dim')).toBe(resolveVar(vars, 'accent-subtle'));
    expect(resolveVar(vars, 'plum-hover')).toBe(resolveVar(vars, 'accent-hover'));
    expect(resolveVar(vars, 'ai-accent')).toBe(resolveVar(vars, 'accent'));
  });

  it('retunes --muted (and --ink-ter) to the approved AA values', () => {
    expect(hex(resolveVar(dark, 'muted'))).toBe('#A8A8B0');
    expect(hex(resolveVar(light, 'muted'))).toBe('#5A5A62');
    expect(resolveVar(dark, 'ink-ter')).toBe(resolveVar(dark, 'muted'));
    expect(resolveVar(light, 'ink-ter')).toBe(resolveVar(light, 'muted'));
  });

  it('defines the light severity text tokens with the approved values', () => {
    expect(hex(resolveVar(light, 'good-text'))).toBe('#17704A');
    expect(hex(resolveVar(light, 'warn-text'))).toBe('#8A6316');
    expect(hex(resolveVar(light, 'bad-text'))).toBe('#B4432B');
  });

  it.each([
    ['dark', dark],
    ['light', light],
  ])('keeps small text tokens at WCAG AA on the %s surface and canvas', (_, vars) => {
    for (const fg of ['muted', 'accent', 'good-text', 'warn-text', 'bad-text']) {
      for (const bg of ['surface', 'canvas']) {
        expect(contrast(resolveVar(vars, fg), resolveVar(vars, bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('gives each skin its own elevation', () => {
    expect(dark['shadow-drawer']).toBeTruthy();
    expect(light['shadow-drawer']).toBeTruthy();
    expect(light['shadow-drawer']).not.toBe(dark['shadow-drawer']);
    expect(light['shadow-pop']).not.toBe(dark['shadow-pop']);
  });
});

describe('reduced motion (SIXTH-620)', () => {
  const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

  it('has a prefers-reduced-motion block outside any @layer', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css.lastIndexOf('@layer')).toBeLessThan(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  });

  it('stops shimmer, fade and slide animations and makes transitions instant', () => {
    expect(block).toMatch(/\*::after/);
    expect(block).toMatch(/animation:\s*none\s*!important/);
    expect(block).toMatch(/transition-duration:\s*0s\s*!important/);
  });
});
