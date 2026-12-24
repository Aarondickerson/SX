import { useCallback, useState, type KeyboardEvent } from 'react';

/**
 * Roving tabindex for a vertical list (D04 keyboard contract): only one row's
 * primary control is in the tab order; ArrowUp/ArrowDown/Home/End move focus
 * between rows. Controls opt in with `data-roving-item`.
 */
export function useRovingList(count: number) {
  const [active, setActive] = useState(0);
  const current = Math.min(active, Math.max(count - 1, 0));

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) || count === 0) return;
      const items = Array.from(
        e.currentTarget.querySelectorAll<HTMLElement>('[data-roving-item]'),
      );
      const from = items.indexOf(document.activeElement as HTMLElement);
      if (from === -1) return;
      e.preventDefault();
      let next = from;
      if (e.key === 'ArrowDown') next = Math.min(from + 1, items.length - 1);
      if (e.key === 'ArrowUp') next = Math.max(from - 1, 0);
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = items.length - 1;
      setActive(next);
      items[next]?.focus();
    },
    [count],
  );

  const itemProps = (index: number) => ({
    'data-roving-item': true,
    tabIndex: index === current ? 0 : -1,
    onFocus: () => setActive(index),
  });

  return { onKeyDown, itemProps };
}
