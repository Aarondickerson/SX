import { useEffect } from 'react';
import { kitCss } from './brandkit';
import { kitOf, usePersonal } from '../data/store';

/** Applies the acting person's own brand kit to the Personal app only (Business never reads this). */
export function BrandKitStyle() {
  const kit = usePersonal((s) => kitOf(s, s.actingId));
  useEffect(() => {
    let el = document.getElementById('px-brandkit') as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement('style');
      el.id = 'px-brandkit';
      document.head.appendChild(el);
    }
    el.textContent = kitCss(kit);
  }, [kit]);
  return null;
}
