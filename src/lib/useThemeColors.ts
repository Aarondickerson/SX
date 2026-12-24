import { useMemo } from 'react';
import { useBrand } from './brand';

/** Resolve current theme token values to rgb() strings (for Recharts etc.). */
export function useThemeColors() {
  const { brandId } = useBrand();
  return useMemo(() => {
    const cs = getComputedStyle(document.documentElement);
    const get = (name: string) => {
      const raw = cs.getPropertyValue(`--${name}`).trim();
      return raw ? `rgb(${raw.replace(/\s+/g, ' ')})` : undefined;
    };
    return {
      line: get('line') ?? '#2B2B30',
      surface: get('surface') ?? '#171719',
      elev: get('elev') ?? '#202024',
      ink: get('ink') ?? '#F5F5F2',
      inkSec: get('ink-sec') ?? '#9E9EA6',
      inkTer: get('muted') ?? '#A8A8B0',
      accentSolid: get('accent-solid') ?? '#2563EB',
      accent: get('accent') ?? '#6FA8FF',
      good: get('good') ?? '#4FB783',
    };
    // brandId in deps so colors recompute on brand switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandId]);
}
