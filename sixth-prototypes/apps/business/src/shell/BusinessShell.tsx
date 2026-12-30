import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AppFrame,
  BottomNav,
  Drawer,
  IconButton,
  IntelligenceDock,
  Rail,
  RailLink,
  SearchBox,
  SecondaryNav,
  Select,
  ThemeToggle,
  TopBar,
  useBreakpoint,
  type SearchResult,
} from '@px/design-system';
import { IntelligenceConsole } from '@px/intelligence-adapter';
import { search, type SearchDoc } from '@px/shared-capabilities';
import { DOMAINS, domainForPath, type NavDomain } from '../config/nav';
import { ROLES, actorFor, canSee, roleByKey } from '../config/roles';
import { businessIntelligence } from '../config/intelligence';
import { businessStore, useBusiness } from '../data/store';
import { Notifications } from './Notifications';
import { TenantMark } from './TenantMark';

export function useRole() {
  const key = useBusiness((s) => s.roleKey);
  return roleByKey(key);
}

function visibleDomains(role: ReturnType<typeof roleByKey>): NavDomain[] {
  return DOMAINS.map((d) => ({ ...d, items: d.items.filter((i) => canSee(role, i.module)) })).filter((d) => d.items.length > 0);
}

export function BusinessShell({ children }: { children: ReactNode }) {
  const bp = useBreakpoint();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const role = useRole();
  const actor = useMemo(() => actorFor(role), [role]);
  const workspace = useBusiness((s) => s.workspace);
  const state = useBusiness((s) => s);
  const [dockOpen, setDockOpen] = useState(bp === 'desktop');
  const [navOpen, setNavOpen] = useState(false);

  const domains = visibleDomains(role).map((d) => ({
    ...d,
    items: d.items.map((i) => (i.module === 'customers' ? { ...i, label: workspace.terms.customers } : i)),
  }));
  const current = domainForPath(pathname) ?? domains[0];
  const currentVisible = domains.find((d) => d.key === current?.key) ?? domains[0];

  const railItems = domains
    .filter((d) => d.key !== 'admin')
    .map((d) => ({ key: d.key, label: d.label, icon: d.icon, to: d.items[0].path, active: d.key === currentVisible?.key }));
  const admin = domains.find((d) => d.key === 'admin');

  const docs = useMemo<SearchDoc[]>(() => {
    const out: SearchDoc[] = [];
    if (canSee(role, 'customers'))
      for (const c of state.customers) out.push({ id: c.id, kind: workspace.terms.customer, title: c.name, subtitle: c.phone, keywords: `${c.email ?? ''} ${c.tags.join(' ')}`, href: `/customers/${c.id}` });
    if (canSee(role, 'inquiries'))
      for (const i of state.inquiries) out.push({ id: i.id, kind: 'Inquiry', title: i.name, subtitle: i.reason, href: `/inquiries` });
    if (canSee(role, 'tasks'))
      for (const t of state.tasks) out.push({ id: t.id, kind: 'Task', title: t.title, subtitle: state.customers.find((c) => c.id === t.customerId)?.name, href: `/tasks` });
    for (const d of domains) for (const i of d.items) out.push({ id: i.path, kind: 'Page', title: i.label, subtitle: d.label, href: i.path });
    return out;
  }, [state, role, workspace, domains]);
  const query = useCallback((q: string): SearchResult[] => search(docs, q), [docs]);

  const switchRole = (key: string) => {
    businessStore.setState((s) => ({ ...s, roleKey: key }));
    const next = roleByKey(key);
    const leaf = DOMAINS.flatMap((d) => d.items).find((i) => pathname.startsWith(i.path));
    if (leaf && !canSee(next, leaf.module)) navigate('/today');
  };

  const fullNav = (
    <div className="flex flex-col gap-5">
      {domains.map((d) => (
        <div key={d.key}>
          <div className="eyebrow mb-1">{d.label}</div>
          <ul role="list">
            {d.items.map((i) => (
              <li key={i.path}>
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center justify-between rounded-control px-2 text-left text-sm text-ink hover:bg-elevated"
                  onClick={() => {
                    setNavOpen(false);
                    navigate(i.path);
                  }}
                >
                  {i.label}
                  {i.deferred && <span className="font-mono text-[10px] uppercase text-muted">Later</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <AppFrame
      rail={
        bp !== 'mobile' ? (
          <Rail
            label="Primary"
            top={<TenantMark workspace={workspace} />}
            items={railItems}
            footer={
              admin ? (
                <RailLink to={admin.items[0].path} label="Admin" icon="admin" active={currentVisible?.key === 'admin'} />
              ) : null
            }
          />
        ) : undefined
      }
      sidebar={
        bp === 'desktop' && currentVisible ? (
          <SecondaryNav
            title={currentVisible.label}
            items={currentVisible.items.map((i) => ({ key: i.path, label: i.label, to: i.path, deferred: i.deferred }))}
            header={
              <div className="border-b border-line px-4 py-3.5">
                <div className="truncate text-sm font-semibold text-ink">{workspace.name}</div>
                <div className="text-xs text-muted">Creekside location</div>
              </div>
            }
          />
        ) : undefined
      }
      topbar={
        <TopBar
          start={
            bp !== 'desktop' ? (
              <>
                <IconButton icon="menu" label="Open navigation" onClick={() => setNavOpen(true)} />
                {bp === 'mobile' && <TenantMark workspace={workspace} />}
              </>
            ) : null
          }
          center={<SearchBox query={query} placeholder={`Search ${workspace.terms.customers.toLowerCase()}, inquiries, tasks…`} />}
          end={
            <>
              <label className="hidden items-center gap-2 lg:flex">
                <span className="whitespace-nowrap text-xs text-muted">Viewing as</span>
                <Select aria-label="Viewing as role" value={role.key} onChange={(e) => switchRole(e.target.value)} className="h-9 w-[170px] text-[13px]">
                  {ROLES.map((r) => (
                    <option key={r.key} value={r.key}>
                      {r.label}
                    </option>
                  ))}
                </Select>
              </label>
              <Notifications />
              <ThemeToggle />
            </>
          }
        />
      }
      panel={
        <IntelligenceDock open={dockOpen} onOpenChange={setDockOpen} breakpoint={bp} subtitle={`${role.label} · ${currentVisible?.label ?? ''}`}>
          <IntelligenceConsole
            adapter={businessIntelligence}
            actor={actor}
            context={{ label: currentVisible?.items.find((i) => pathname.startsWith(i.path))?.label ?? 'Workspace', route: pathname }}
            suggestions={['Follow up with Dana tomorrow', 'Schedule an appointment for Alex tomorrow', 'Summarize the week', 'Follow up with Priya']}
          />
        </IntelligenceDock>
      }
      bottomNav={bp === 'mobile' ? <BottomNav items={railItems.slice(0, 5).map((r) => ({ ...r, label: r.label.split(' ')[0] }))} /> : undefined}
    >
      {children}
      <Drawer open={navOpen} onClose={() => setNavOpen(false)} title={workspace.name} side="left" width={300}>
        <label className="mb-5 flex flex-col gap-1.5 lg:hidden">
          <span className="text-xs text-muted">Viewing as</span>
          <Select value={role.key} onChange={(e) => switchRole(e.target.value)}>
            {ROLES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </Select>
        </label>
        {fullNav}
      </Drawer>
    </AppFrame>
  );
}
