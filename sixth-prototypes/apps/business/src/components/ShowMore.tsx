import { useEffect, useState } from 'react';
import { Button } from '@px/design-system';

/**
 * Long lists start with `step` rows and grow by `step` on request. The cap
 * resets when `resetKey` changes (a new filter or scope), not when a row in
 * the list changes, so ticking a task doesn't fold the list back up.
 */
export function useCapped<T>(items: T[], step: number, resetKey?: unknown) {
  const [limit, setLimit] = useState(step);
  useEffect(() => setLimit(step), [resetKey, step]);
  const shown = Math.min(limit, items.length);
  return {
    visible: items.slice(0, limit),
    shown,
    total: items.length,
    remaining: items.length - shown,
    step,
    more: () => setLimit((n) => n + step),
  };
}

export function ShowMore({ cap, noun }: { cap: ReturnType<typeof useCapped<unknown>>; noun: string }) {
  if (cap.remaining <= 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button size="sm" variant="secondary" onClick={cap.more}>
        Show {Math.min(cap.step, cap.remaining)} more
      </Button>
      <span className="text-caption text-muted" aria-live="polite">
        Showing {cap.shown} of {cap.total} {noun}
      </span>
    </div>
  );
}
