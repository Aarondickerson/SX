import { useEffect } from 'react';
import { toTriplet, useTheme } from '@px/design-system';
import { accentFor } from '../data/config';
import type { WorkspaceConfig } from '../data/types';

const VARS = ['--accent', '--accent-solid', '--accent-hover', '--accent-subtle'] as const;

/**
 * Applies the tenant accent (white-label). Only the accent group is
 * skinnable; ink, surfaces, severity and the Sixth dot never change.
 */
export function TenantTheme({ config }: { config: WorkspaceConfig }) {
  const { resolved } = useTheme();
  const { accentPreset, customAccent } = config.brand;
  useEffect(() => {
    const root = document.documentElement;
    if (accentPreset === 'sixth') {
      VARS.forEach((v) => root.style.removeProperty(v));
      return;
    }
    const set = accentFor(config)[resolved];
    const values = [set.accent, set.solid, set.hover, set.subtle];
    VARS.forEach((v, i) => {
      const t = toTriplet(values[i]);
      if (t) root.style.setProperty(v, t);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accentPreset, customAccent, resolved]);
  return null;
}
