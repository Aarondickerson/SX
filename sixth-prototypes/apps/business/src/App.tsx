import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Button, EmptyState, PermissionNote } from '@px/design-system';
import { BusinessShell } from './shell/BusinessShell';
import type { ModuleKey } from './config/nav';
import { canSee } from './config/roles';
import { useRole } from './hooks/access';
import { Page } from './components/Page';
import { TodayPage } from './pages/Today';
import { CustomersPage } from './pages/Customers';
import { CustomerRecordPage } from './pages/CustomerRecord';
import { InquiriesPage } from './pages/Inquiries';
import { InquiryReviewPage } from './pages/InquiryReview';
import { TasksPage } from './pages/Tasks';
import { SchedulePage } from './pages/Schedule';
import { ActivityPage } from './pages/Activity';
import { ReportsPage } from './pages/Reports';
import { DEFERRED, DeferredPage } from './pages/Deferred';
import { ConfigurationPage } from './pages/admin/Configuration';
import { BrandingPage } from './pages/admin/Branding';
import { WorkspaceSettingsPage } from './pages/admin/WorkspaceSettings';
import { RolesPage } from './pages/admin/Roles';
import { PrototypeDataPage } from './pages/PrototypeData';

/** Direct links to a page the role can't use explain why instead of rendering it. */
function Guarded({ module, children }: { module: ModuleKey; children: ReactNode }) {
  const role = useRole();
  if (!canSee(role, module))
    return (
      <Page width="narrow">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-ink">Not available for {role.label}</h1>
        <PermissionNote role={role.label} what="This page" />
      </Page>
    );
  return <>{children}</>;
}

const ROUTES: { path: string; module: ModuleKey; element: ReactNode }[] = [
  { path: '/today', module: 'today', element: <TodayPage /> },
  { path: '/customers', module: 'customers', element: <CustomersPage /> },
  { path: '/customers/:id', module: 'customers', element: <CustomerRecordPage /> },
  { path: '/inquiries', module: 'inquiries', element: <InquiriesPage /> },
  { path: '/inquiries/:id', module: 'inquiries', element: <InquiryReviewPage /> },
  { path: '/tasks', module: 'tasks', element: <TasksPage /> },
  { path: '/schedule', module: 'schedule', element: <SchedulePage /> },
  { path: '/activity', module: 'activity', element: <ActivityPage /> },
  { path: '/reports', module: 'reports', element: <ReportsPage /> },
  { path: '/growth/campaigns', module: 'campaigns', element: <DeferredPage spec={DEFERRED.campaigns} /> },
  { path: '/services', module: 'services', element: <DeferredPage spec={DEFERRED.services} /> },
  { path: '/admin/workspace', module: 'workspace', element: <WorkspaceSettingsPage /> },
  { path: '/admin/configuration', module: 'configuration', element: <ConfigurationPage /> },
  { path: '/admin/roles', module: 'roles', element: <RolesPage /> },
  { path: '/admin/branding', module: 'branding', element: <BrandingPage /> },
  { path: '/admin/data', module: 'data', element: <PrototypeDataPage /> },
];

export function App() {
  return (
    <BusinessShell>
      <Routes>
        <Route path="/" element={<Navigate to="/today" replace />} />
        {ROUTES.map((r) => (
          <Route key={r.path} path={r.path} element={<Guarded module={r.module}>{r.element}</Guarded>} />
        ))}
        <Route
          path="*"
          element={
            <Page width="narrow">
              <EmptyState icon="search" title="Page not found" body="That address doesn't match a page in this prototype." action={<Button onClick={() => history.back()}>Go back</Button>} />
            </Page>
          }
        />
      </Routes>
    </BusinessShell>
  );
}
