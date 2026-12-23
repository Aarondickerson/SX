import { describe, it, expect } from 'vitest';
import { NAV_GROUPS, ADMIN_NAV, AVAILABLE_MODULES } from './config';

describe('Navigation v1.1 IA (SX-DESIGN-NAV-001 §2)', () => {
  it('defines six primary domains in the approved grouping', () => {
    // Five grouped domains + Admin (rendered separately in footer/rail) = six.
    expect(NAV_GROUPS.map((g) => g.key)).toEqual([
      'work',
      'operations',
      'growth',
      'analytics',
      'services',
    ]);
    expect(ADMIN_NAV.length).toBeGreaterThan(0);
  });

  it('places the approved items under the right domains', () => {
    const byKey = Object.fromEntries(NAV_GROUPS.map((g) => [g.key, g.items.map((i) => i.key)]));
    expect(byKey.work).toEqual(['home', 'patients', 'tasks']);
    expect(byKey.operations).toEqual(['schedule', 'inbox', 'insurance']);
    expect(byKey.growth).toEqual(['growth', 'smile']);
    expect(byKey.analytics).toEqual(['performance']);
    expect(byKey.services).toEqual(['services', 'support']);
  });

  it('surfaces Settings and Usage & billing under Admin', () => {
    expect(ADMIN_NAV.map((i) => i.key)).toEqual(['settings', 'billing']);
  });

  it('canonicalises Tasks & activity at /tasks and Service requests at /services', () => {
    const items = [...NAV_GROUPS.flatMap((g) => g.items), ...ADMIN_NAV];
    expect(items.find((i) => i.key === 'tasks')?.path).toBe('/tasks');
    expect(items.find((i) => i.key === 'services')?.path).toBe('/services');
  });

  it('gates not-yet-available modules (comms Inbox, Insurance) rather than linking them', () => {
    const ops = NAV_GROUPS.find((g) => g.key === 'operations')!;
    expect(ops.items.find((i) => i.key === 'inbox')?.gated).toBe(true);
    expect(ops.items.find((i) => i.key === 'insurance')?.gated).toBe(true);
    expect(AVAILABLE_MODULES.inbox).toBe(false);
    expect(AVAILABLE_MODULES.insurance).toBe(false);
    expect(AVAILABLE_MODULES.tasks).toBe(true);
    expect(AVAILABLE_MODULES.services).toBe(true);
  });

  it('never exposes the contextual intelligence as a nav tab, nor the retired pipeline route', () => {
    const items = [...NAV_GROUPS.flatMap((g) => g.items), ...ADMIN_NAV];
    expect(items.some((i) => /sixth|intelligence/i.test(i.key) || /sixth|intelligence/i.test(i.label))).toBe(false);
    expect(items.some((i) => i.path.includes('pipeline'))).toBe(false);
  });
});
