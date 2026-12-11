import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/icons';
import { IconButton } from './primitives';
import { cn } from '@/lib/cn';

function useLockScroll(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  width = 440,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useLockScroll(open);
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 animate-fade-in bg-scrim/70" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative flex h-full animate-slide-in flex-col border-l border-line bg-surface shadow-drawer"
        style={{ width: `min(${width}px, 92vw)` }}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="min-w-0">{title}</div>
          <IconButton label="Close" onClick={onClose}>
            <Icon.close size={16} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line p-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useLockScroll(open);
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div className="fixed inset-0 animate-fade-in bg-scrim/70" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'relative my-auto flex max-h-[92vh] w-full animate-fade-in flex-col rounded-2xl border border-line bg-surface shadow-pop',
        )}
        style={{ maxWidth: width }}
      >
        <div className="flex items-start justify-between border-b border-line px-6 py-4">
          <div>
            {title && <h2 className="font-display text-xl font-bold text-ink-pri">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-ink-sec">{subtitle}</p>}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <Icon.close size={16} />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
