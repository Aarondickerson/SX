import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { SidebarContent } from './Sidebar';
import { Topbar } from './Topbar';
import { useSession } from '@/lib/session';
import { DESKTOP_QUERY, TABLET_QUERY, useMediaQuery } from '@/lib/useMediaQuery';

const COLLAPSE_KEY = 'wfd-connect:nav-collapsed:v1';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Responsive navigation shell (SX-DESIGN-NAV-001 §5):
 *  - ≥ lg / 1024 (desktop): persistent sidebar, expanded ↔ collapsed rail (user-toggled, persisted).
 *  - md / 768–1023.98 (tablet): persistent rail + expand-overlay over a dimmed scrim — content does NOT reflow.
 *  - < md / 768 (mobile): off-canvas drawer opened from the topbar hamburger.
 * ⌘\ / Ctrl+\ toggles collapse (desktop) or the expand-overlay (tablet/mobile).
 */
export function AppShell() {
  const { session, user } = useSession();
  const loc = useLocation();

  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const isTablet = useMediaQuery(TABLET_QUERY);

  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const persistCollapsed = useCallback((next: boolean) => {
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, []);

  const openOverlay = useCallback(() => {
    triggerRef.current = (document.activeElement as HTMLElement) ?? null;
    setOverlayOpen(true);
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlayOpen(false);
    // Return focus to the control that opened the overlay (§8).
    triggerRef.current?.focus?.();
  }, []);

  // Desktop never uses the overlay; collapse is inline. Close it on resize up.
  useEffect(() => {
    if (isDesktop && overlayOpen) setOverlayOpen(false);
  }, [isDesktop, overlayOpen]);

  // ⌘\ / Ctrl+\ — collapse (desktop) or toggle the expand-overlay (tablet/mobile).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        if (isDesktop) persistCollapsed(!collapsed);
        else setOverlayOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDesktop, collapsed, persistCollapsed]);

  // Overlay: Esc to close, trap Tab focus, move initial focus into the panel.
  useEffect(() => {
    if (!overlayOpen) return;
    const panel = panelRef.current;
    const focusables = () =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeOverlay();
        return;
      }
      if (e.key === 'Tab') {
        const items = focusables();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [overlayOpen, closeOverlay]);

  if (!session || !user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!session.mfaVerified) return <Navigate to="/login" replace />;
  if (!session.locationId) return <Navigate to="/select-location" replace />;

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* Desktop: persistent sidebar, expanded or collapsed rail (user-toggled). */}
      {isDesktop && (
        <aside className="shrink-0 border-r border-line">
          <SidebarContent
            variant={collapsed ? 'rail' : 'expanded'}
            collapsible
            onToggleCollapse={() => persistCollapsed(!collapsed)}
            toggleLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          />
        </aside>
      )}

      {/* Tablet: persistent rail; expanding overlays a panel over dimmed content. */}
      {isTablet && (
        <aside className="shrink-0 border-r border-line">
          <SidebarContent variant="rail" collapsible onToggleCollapse={openOverlay} toggleLabel="Expand sidebar" />
        </aside>
      )}

      {/* Tablet expand-overlay + mobile drawer: expanded nav over a scrim (no reflow). */}
      {overlayOpen &&
        !isDesktop &&
        createPortal(
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="absolute inset-0 animate-fade-in bg-scrim/70" onClick={closeOverlay} />
            <div ref={panelRef} className="relative animate-slide-in border-r border-line shadow-drawer">
              <SidebarContent
                variant="expanded"
                onNavigate={closeOverlay}
                collapsible
                onToggleCollapse={closeOverlay}
                toggleLabel="Collapse sidebar"
              />
            </div>
          </div>,
          document.body,
        )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={openOverlay} />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
