import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from './cn';
import { Icon } from './icons';
import { Kbd } from './primitives';

export interface SearchResult {
  id: string;
  kind: string;
  title: string;
  subtitle?: string;
  href: string;
}

/**
 * Smart-search combobox (ARIA 1.2 pattern). Each app supplies `query`, which
 * must only return records the current role or person may see. "/" focuses it.
 */
export function SearchBox({ query, placeholder = 'Search' }: { query: (q: string) => SearchResult[]; placeholder?: string }) {
  const navigate = useNavigate();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const hits = useMemo(() => query(q), [query, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQ('');
    navigate(href);
  };

  return (
    <div className="relative w-full max-w-[520px]">
      <label htmlFor={`${id}-q`} className="sr-only">
        Search
      </label>
      <Icon name="search" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input
        ref={inputRef}
        id={`${id}-q`}
        role="combobox"
        aria-expanded={open && q.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && hits[active] ? `${id}-opt-${active}` : undefined}
        value={q}
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, hits.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter' && hits[active]) {
            e.preventDefault();
            go(hits[active].href);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className="h-control w-full rounded-full border border-control-border bg-surface pl-9 pr-3 text-sm sm:pr-14 text-ink placeholder:text-muted focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
        <Kbd>/</Kbd>
      </span>
      {open && q.length > 0 && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 top-12 z-50 max-h-80 overflow-y-auto rounded-card border border-line bg-surface p-1 shadow-pop"
        >
          {hits.length === 0 ? (
            <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-2.5 text-sm text-muted">
              No matches for "{q}"
            </li>
          ) : (
            hits.map((h, i) => (
              <li
                key={`${h.kind}-${h.id}`}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(h.href);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn('flex cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2', i === active && 'bg-elevated')}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{h.title}</span>
                  {h.subtitle && <span className="block truncate text-xs text-muted">{h.subtitle}</span>}
                </span>
                <span className="shrink-0 font-mono text-micro uppercase tracking-[0.08em] text-muted">{h.kind}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
