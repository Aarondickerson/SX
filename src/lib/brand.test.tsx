import { describe, it, expect } from 'vitest';
import { BRANDS } from './brand';

/**
 * Sixth (U14): the canonical default AI assistant name is "Sixth" across every
 * brand. Tenant-specific naming is an explicit white-label exception, never an
 * auto-derived per-tenant default — so the shipped defaults must read "Sixth".
 */
describe('brand.ai canonical default', () => {
  it('defaults every brand AI name to "Sixth"', () => {
    for (const brand of Object.values(BRANDS)) {
      expect(brand.ai).toBe('Sixth');
    }
  });

  it('no brand still carries the legacy "SX Intelligence" / "WFD Intelligence" name', () => {
    for (const brand of Object.values(BRANDS)) {
      expect(brand.ai).not.toMatch(/Intelligence/);
    }
  });
});
