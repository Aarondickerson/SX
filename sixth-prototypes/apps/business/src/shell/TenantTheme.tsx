import { useEffect } from 'react';
import { accentStyle, useTheme } from '@px/design-system';
import { accentFor } from '../data/config';
import type { WorkspaceConfig } from '../data/types';

const VARS = ['--accent', '--accent-solid', '--accent-hover', '--accent-subtle'] as const;

/**
 * Applies the tenant accent (white-label) to the document, so overlays and
 * portals pick it up too. Only the accent group is skinnable; ink, surfaces,
 * severity and the Sixth dot never change.
 */
export function TenantTheme({ config }: { config: WorkspaceConfig }) {
  const { resolved } = useTheme();
  const { accentPreset, customAccent } = config.brand;
  useEffect(() => {
    const root = document.documentElement;
    VARS.forEach((v) => root.style.removeProperty(v));
    if (accentPreset === 'sixth') return;
    const set = accentFor(config)[resolved];
    for (const [k, v] of Object.entries(accentStyle(set))) root.style.setProperty(k, String(v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accentPreset, customAccent, resolved]);
  return null;
}
