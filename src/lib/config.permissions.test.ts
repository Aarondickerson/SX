import { describe, it, expect } from 'vitest';
import { ROLES } from './config';
import type { Capability } from './types';

const has = (caps: Capability[] | '*' | undefined, c: Capability) =>
  caps === '*' || !!caps?.includes(c);

describe('Role permission matrix (SX-DESIGN-NAV-001 §6a, Aaron ruling 2026-12-16)', () => {
  it('front office can submit + track Service requests, nothing privileged', () => {
    const fo = ROLES.front_office;
    // Service requests destination stays visible for front office.
    expect(fo.modules).toContain('services');
    // Allowed capabilities.
    expect(has(fo.capabilities, 'service.submit')).toBe(true);
    expect(has(fo.capabilities, 'service.track')).toBe(true);
    // Restricted to explicitly authorized roles.
    expect(has(fo.capabilities, 'service.authorize')).toBe(false);
    expect(has(fo.capabilities, 'finance.approve')).toBe(false);
    expect(has(fo.capabilities, 'ad_spend.authorize')).toBe(false);
    expect(has(fo.capabilities, 'subscription.manage')).toBe(false);
  });

  it('front office cannot reach financial / subscription destinations', () => {
    const fo = ROLES.front_office;
    expect(fo.modules).not.toContain('billing');
    expect(fo.modules).not.toContain('settings');
    expect(fo.modules).not.toContain('insurance');
    expect(fo.modules).not.toContain('growth');
    expect(fo.modules).not.toContain('performance');
  });

  it('office manager may authorize paid services and ad spend, but not subscriptions or financial approvals', () => {
    const om = ROLES.office_manager;
    expect(has(om.capabilities, 'service.authorize')).toBe(true);
    expect(has(om.capabilities, 'ad_spend.authorize')).toBe(true);
    expect(has(om.capabilities, 'subscription.manage')).toBe(false);
    expect(has(om.capabilities, 'finance.approve')).toBe(false);
  });

  it('leadership and workspace admin hold all capabilities', () => {
    expect(ROLES.leadership.capabilities).toBe('*');
    expect(ROLES.workspace_admin.capabilities).toBe('*');
  });

  it('every role declares an explicit capability set', () => {
    for (const role of Object.values(ROLES)) {
      expect(role.capabilities).toBeDefined();
    }
  });
});
