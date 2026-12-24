import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface RecordTab<T extends string> {
  id: T;
  label: ReactNode;
}

/**
 * D04-3 record tabs. Active = semibold weight + `--accent` label + underline,
 * so selection never relies on colour alone. ArrowLeft/ArrowRight/Home/End move
 * selection (automatic activation); only the selected tab is in the tab order.
 * Below `md` the row scrolls horizontally instead of wrapping.
 */
export function RecordTabs<T extends string>({
  tabs,
  value,
  onChange,
  idPrefix,
  label = 'Record sections',
}: {
  tabs: RecordTab<T>[];
  value: T;
  onChange: (id: T) => void;
  idPrefix: string;
  label?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const from = tabs.findIndex((t) => t.id === value);
    let next = from;
    if (e.key === 'ArrowRight') next = (from + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (from - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="-mx-1 flex gap-1 overflow-x-auto border-b border-line px-1"
    >
      {tabs.map((t, i) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${t.id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${t.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              'relative shrink-0 whitespace-nowrap rounded-t-md px-3 py-2.5 text-sm transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
              selected ? 'font-semibold text-accent' : 'font-medium text-ink-sec hover:text-ink-pri',
            )}
          >
            {t.label}
            {selected && <span aria-hidden className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />}
          </button>
        );
      })}
    </div>
  );
}

export function RecordTabPanel({
  idPrefix,
  id,
  children,
}: {
  idPrefix: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${id}`}
      aria-labelledby={`${idPrefix}-tab-${id}`}
      tabIndex={0}
      className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-xl"
    >
      {children}
    </div>
  );
}
