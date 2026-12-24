import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/shell/AppShell';
import { PermissionDenied } from '@/components/ui/states';
import { useSession } from '@/lib/session';
import type { ModuleKey } from '@/lib/types';
import { ROLES } from '@/lib/config';

import Login from '@/pages/Login';
import LocationSelect from '@/pages/LocationSelect';
import Home from '@/pages/Home';
import Patients from '@/pages/Patients';
import Record from '@/pages/Record';
import Tasks from '@/pages/Tasks';
import Growth from '@/pages/Growth';
import Performance from '@/pages/Performance';
import Schedule from '@/pages/Schedule';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';
import { Billing, Insurance, ServiceRequests, SmileStudio, Support } from '@/pages/stubs';

const ComponentStates = lazy(() => import('@/pages/dev/ComponentStates'));

function Guard({ module, children }: { module: ModuleKey; children: JSX.Element }) {
  const { canAccess, user } = useSession();
  if (!canAccess(module)) return <PermissionDenied role={user ? ROLES[user.role].label : undefined} />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/select-location" element={<LocationSelect />} />
      {import.meta.env.DEV && (
        <Route
          path="/dev/states"
          element={
            <Suspense fallback={null}>
              <ComponentStates />
            </Suspense>
          }
        />
      )}

      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/patients" element={<Guard module="patients"><Patients /></Guard>} />
        {/* Standalone pipeline retired (SX-DESIGN-NAV-001 §9.2): the board is now
            a "group by stage" view inside the Patients directory. Preserve
            existing bookmarks/deep links via redirects. */}
        <Route path="/patients/pipeline" element={<Navigate to="/patients?view=board" replace />} />
        <Route path="/pipeline" element={<Navigate to="/patients?view=board" replace />} />
        <Route path="/patients/:id" element={<Guard module="patients"><Record /></Guard>} />
        {/* Tasks & activity is canonical at /tasks (Work). Interim redirect keeps
            the old /inbox bookmark resolving until the comms Inbox (U05/U06)
            ships and reclaims /inbox. SX-DESIGN-NAV-001 §4/§9.1. */}
        <Route path="/tasks" element={<Guard module="tasks"><Tasks /></Guard>} />
        <Route path="/inbox" element={<Navigate to="/tasks" replace />} />
        <Route path="/schedule" element={<Guard module="schedule"><Schedule /></Guard>} />
        <Route path="/smile" element={<Guard module="smile"><SmileStudio /></Guard>} />
        <Route path="/growth" element={<Guard module="growth"><Growth /></Guard>} />
        <Route path="/performance" element={<Guard module="performance"><Performance /></Guard>} />
        <Route path="/insurance" element={<Insurance />} />
        <Route path="/services" element={<Guard module="services"><ServiceRequests /></Guard>} />
        <Route path="/settings" element={<Guard module="settings"><Settings /></Guard>} />
        <Route path="/billing" element={<Guard module="billing"><Billing /></Guard>} />
        <Route path="/support" element={<Guard module="support"><Support /></Guard>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
