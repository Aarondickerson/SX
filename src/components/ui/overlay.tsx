import type { CSSProperties, ReactNode } from 'react';
import {
  ModalOverlay,
  Modal as AriaModal,
  Dialog,
  Heading,
} from 'react-aria-components';
import { Icon } from '@/components/icons';
import { IconButton } from './primitives';

/**
 * Overlays reimplemented on React Aria Components (Untitled UI foundation,
 * ADR-R0-07). React Aria provides focus trap, Escape-to-close, outside-click
 * dismiss, return-focus-to-trigger, scroll lock and aria-modal wiring.
 *
 * Public API is unchanged (controlled `open` / `onClose`) so no page changes.
 * All styling uses SX semantic tokens only — no hardcoded brand colors — so
 * white-labeling is preserved (token bridge, not token replacement).
 */

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  width = 440,
  label = 'Panel',
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  /** Accessible name for the dialog (title can be arbitrary markup). */
  label?: string;
}) {
  return (
    <ModalOverlay
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      isDismissable
      className="fixed inset-0 z-50 flex justify-end bg-scrim/70 data-[entering]:animate-fade-in data-[entering]:[animation-duration:var(--motion-standard)]"
    >
      {/* Below 768 px the slide-over becomes a full-height, full-width sheet (D04). */}
      <AriaModal
        className="h-full w-full data-[entering]:animate-slide-in data-[entering]:[animation-duration:var(--motion-standard)] data-[entering]:[animation-timing-function:var(--ease-standard)] md:w-[min(var(--drawer-w),92vw)]"
        style={{ '--drawer-w': `${width}px` } as CSSProperties}
      >
        <Dialog
          aria-label={label}
          className="flex h-full flex-col border-l border-line bg-surface shadow-drawer outline-none"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="min-w-0">{title}</div>
            <IconButton label="Close" onClick={onClose}>
              <Icon.close size={16} />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="border-t border-line p-4">{footer}</div>}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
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
  return (
    <ModalOverlay
      isOpen={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      isDismissable
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-scrim/70 p-4 data-[entering]:animate-fade-in sm:p-8"
    >
      <AriaModal
        className="relative my-auto w-full data-[entering]:animate-fade-in"
        style={{ maxWidth: width }}
      >
        <Dialog className="flex max-h-[92vh] flex-col rounded-2xl border border-line bg-surface shadow-pop outline-none">
          <div className="flex items-start justify-between border-b border-line px-6 py-4">
            <div>
              {title && (
                <Heading
                  slot="title"
                  className="font-display text-xl font-bold text-ink-pri"
                >
                  {title}
                </Heading>
              )}
              {subtitle && <p className="mt-0.5 text-sm text-ink-sec">{subtitle}</p>}
            </div>
            <IconButton label="Close" onClick={onClose}>
              <Icon.close size={16} />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}
