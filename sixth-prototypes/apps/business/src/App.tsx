import { Navigate, Route, Routes } from 'react-router-dom';
import { PermissionNote } from '@px/design-system';
import { BusinessShell, useRole } from './shell/BusinessShell';
import { DOMAINS, type ModuleKey } from './config/nav';
import { canSee } from './config/roles';
import { TodayPage } from './pages/Today';
import { ModulePage } from './pages/ModulePage';
import { PrototypeDataPage } from './pages/PrototypeData';

const INTRO: Partial<Record<ModuleKey, string>> = {
  customers: 'Customer and people records with search, filters, create and edit, and the record view with activity and follow-ups. The WFD pack labels them Patients.',
  inquiries: 'Inquiry review: identify an existing person or create one after review, link reversibly (never auto-merge), then assign a follow-up that surfaces in Today.',
  tasks: 'Tasks and follow-ups with owners, due states, complete and reopen, and filters by owner and status.',
  schedule: 'Scheduling over the simulated practice system: request versus confirmed, internal meetings, conflicts, and no false confirmation.',
  activity: 'Workspace history and activity across records, filterable by person and type.',
  reports: 'Basic reports from deterministic metric definitions, with source and freshness, unknown kept distinct from zero, and a table for every chart.',
  campaigns: 'Campaign planning and publishing.',
  services: 'Service requests to The Ward with quote, approval and status.',
  workspace: 'Workspace settings: name, locations, notification preferences and the white-label disclosure.',
  configuration: 'Guided configuration: capability selection, module review, preferences, and preview before commit.',
  roles: 'Roles and access: role switching, what each role sees, and why hidden items are hidden.',
  branding: 'Tenant branding with live preview and contrast safeguards; Sixth stays in the background.',
};

function Guarded({ module, children }: { module: ModuleKey; children: React.ReactNode }) {
  const role = useRole();
  if (!canSee(role, module))
    return (
      <div className="mx-auto max-w-[720px] px-5 py-7 md:px-8">
        <PermissionNote role={role.label} what="This page" />
      </div>
    );
  return <>{children}</>;
}

export function App() {
  const leaves = DOMAINS.flatMap((d) => d.items);
  return (
    <BusinessShell>
      <Routes>
        <Route path="/" element={<Navigate to="/today" replace />} />
        <Route path="/today" element={<Guarded module="today"><TodayPage /></Guarded>} />
        <Route path="/admin/data" element={<Guarded module="data"><PrototypeDataPage /></Guarded>} />
        {leaves
          .filter((l) => l.module !== 'today' && l.module !== 'data')
          .map((l) => (
            <Route
              key={l.path}
              path={`${l.path}/*`}
              element={
                <Guarded module={l.module}>
                  <ModulePage title={l.label} intro={INTRO[l.module] ?? ''} deferred={l.deferred} />
                </Guarded>
              }
            />
          ))}
        <Route path="*" element={<ModulePage title="Page not found" intro="That address doesn't match a page in this prototype." phase="no phase" />} />
      </Routes>
    </BusinessShell>
  );
}
