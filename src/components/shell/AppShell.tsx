import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Sidebar, SidebarContent } from './Sidebar';
import { Topbar } from './Topbar';
import { useSession } from '@/lib/session';

export function AppShell() {
  const { session, user } = useSession();
  const loc = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!session || !user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!session.mfaVerified) return <Navigate to="/login" replace />;
  if (!session.locationId) return <Navigate to="/select-location" replace />;

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <Sidebar />

      {/* mobile off-canvas drawer */}
      {menuOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="absolute inset-0 animate-fade-in bg-scrim/70"
              onClick={() => setMenuOpen(false)}
            />
            <div className="relative animate-slide-in border-r border-line shadow-drawer">
              <SidebarContent onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>,
          document.body,
        )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
