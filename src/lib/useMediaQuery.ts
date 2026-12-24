import { useEffect, useState } from 'react';

/**
 * Shell breakpoints (D04 responsive contract): desktop ≥1024, tablet 768–1023.98, mobile <768.
 * Kept equal to Tailwind's default `lg` / `md` screens so classes and JS agree.
 */
export const DESKTOP_QUERY = '(min-width: 1024px)';
export const TABLET_QUERY = '(min-width: 768px) and (max-width: 1023.98px)';

/** Subscribe to a CSS media query. SSR-safe (returns false before mount). */
export function useMediaQuery(query: string): boolean {
  const read = () =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false;

  const [matches, setMatches] = useState(read);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}
