import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppFrame,
  BottomNav,
  cn,
  CollapsibleNav,
  DensityProvider,
  Drawer,
  IconButton,
  IntelligenceDock,
  SearchBox,
  Select,
  ThemeToggle,
  TopBar,
  useBreakpoint,
  useMediaQuery,
  useNavCollapsed,
  type Density,
  type IconName,
  type NavItem,
  type SearchResult,
} from '@px/design-system';
import { IntelligenceConsole, type RequestContext } from '@px/intelligence-adapter';
import { search, type SearchDoc } from '@px/shared-capabilities';
import { domainForPath, leafForPath, moduleEnabled, visibleDomains } from '../config/nav';
import { ROLES, canSee, roleByKey } from '../config/roles';
import { configuredIntelligence } from '../config/intelligence';
import { businessStore, useBusiness, useConfig } from '../data/store';
import { useActor, useRole } from '../hooks/access';
import { requestAccess } from '../domain/actions';
import { Notifications } from './Notifications';
import { PreviewBanner } from './PreviewBanner';
import { TenantMark } from './TenantMark';
import { TenantTheme } from './TenantTheme';
import { ReadingPage } from '../components/Page';

export { useRole };

interface ShellApi {
  /** Opens Sixth and runs the request in the current context. */
  askSixth: (text: string) => void;
  /** Pages describe the record on screen so Sixth works in context. */
  setSixthContext: (ctx: RequestContext | null) => void;
  sixthEnabled: boolean;
}

const ShellCtx = createContext<ShellApi>({ askSixth: () => undefined, setSixthContext: () => undefined, sixthEnabled: false });

export function useShell() {
  return useContext(ShellCtx);
}

/** Registers the open record as Sixth's context while the page is mounted. */
export function useSixthContext(ctx: RequestContext | null) {
  const { setSixthContext } = useShell();
  const key = ctx ? `${ctx.label}|${ctx.recordId ?? ''}` : '';
  useEffect(() => {
    setSixthContext(ctx);
    return () => setSixthContext(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

// Suggestions are requests that succeed; the failure demos stay reachable by
// typing them (see businessScenarios).
const SUGGESTIONS: Record<string, string[]> = {
  default: ['Follow up with Dana tomorrow', 'Schedule an appointment for Alex tomorrow', 'Summarize the week', 'Follow up with Priya on Monday'],
  record: ['Follow up tomorrow', 'Book an appointment next week'],
  reports: ['Summarize the week'],
};

/**
 * After in-app navigation, move focus to the new page's main heading so
 * keyboard and screen-reader users start on the page they asked for. Pages
 * that render their heading after loading are waited for briefly.
 */
function useRouteFocus(pathname: string) {
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    const main = document.getElementById('main');
    if (!main) return;
    const focusHeading = () => {
      const h1 = main.querySelector<HTMLElement>('h1');
      if (!h1) return false;
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
      return true;
    };
    if (focusHeading()) return;
    const obs = new MutationObserver(() => focusHeading() && obs.disconnect());
    obs.observe(main, { childList: true, subtree: true });
    const stop = window.setTimeout(() => obs.disconnect(), 2000);
    return () => {
      obs.disconnect();
      window.clearTimeout(stop);
    };
  }, [pathname]);
}

const PAGE_ICON: Record<string, IconName> = {
  today: 'today',
  customers: 'users',
  inquiries: 'inbox',
  tasks: 'check',
  schedule: 'calendar',
  activity: 'journal',
  campaigns: 'growth',
  reports: 'analytics',
  services: 'services',
  workspace: 'home',
  configuration: 'widget',
  roles: 'lock',
  branding: 'eye',
  data: 'refresh',
};

/** Operational and admin views are compact; daily work and records are comfortable (SX-DS-01 §7). */
export function densityFor(pathname: string): Density {
  return /^\/(admin|reports|activity)(\/|$)/.test(pathname) ? 'compact' : 'comfortable';
}

export function BusinessShell({ children }: { children: ReactNode }) {
  const bp = useBreakpoint();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const role = useRole();
  const actor = useActor();
  const cfg = useConfig();
  const state = useBusiness((s) => s);
  const [dockOpen, setDockOpen] = useState(bp === 'desktop');
  const wide = useMediaQuery('(min-width: 1280px)');
  const [navOpen, setNavOpen] = useState(false);
  const [pageCtx, setPageCtx] = useState<RequestContext | null>(null);
  const [request, setRequest] = useState<{ text: string; nonce: number } | undefined>();
  const adapter = useMemo(() => configuredIntelligence(), []);
  useRouteFocus(pathname);

  const domains = visibleDomains(role, cfg);
  const current = domainForPath(pathname) ?? domains[0];
  const currentVisible = domains.find((d) => d.key === current?.key) ?? domains[0];
  const leaf = leafForPath(pathname);

  const railItems = domains
    .filter((d) => d.key !== 'admin')
    .map((d) => ({ key: d.key, label: d.label, icon: d.icon, to: d.items[0].path, active: d.key === currentVisible?.key }));
  const navItems: NavItem[] = domains.flatMap((d) =>
    d.items.map((i) => ({ key: i.path, label: i.label, icon: PAGE_ICON[i.module] ?? d.icon, to: i.path, active: leaf?.path === i.path, group: d.label })),
  );

  const docs = useMemo<SearchDoc[]>(() => {
    const out: SearchDoc[] = [];
    if (canSee(role, 'customers'))
      for (const c of state.customers)
        out.push({ id: c.id, kind: cfg.terms.customer, title: c.name, subtitle: c.phone, keywords: `${c.email ?? ''} ${c.tags.join(' ')}`, href: `/customers/${c.id}` });
    if (canSee(role, 'inquiries'))
      for (const i of state.inquiries) out.push({ id: i.id, kind: 'Inquiry', title: i.name, subtitle: i.reason, keywords: i.phone, href: `/inquiries/${i.id}` });
    if (canSee(role, 'tasks'))
      for (const t of state.tasks)
        out.push({ id: t.id, kind: t.done ? 'Done task' : 'Task', title: t.title, subtitle: state.customers.find((c) => c.id === t.customerId)?.name, keywords: t.owner, href: t.customerId ? `/customers/${t.customerId}` : '/tasks' });
    for (const d of domains) for (const i of d.items) out.push({ id: i.path, kind: 'Page', title: i.label, subtitle: d.label, href: i.path });
    return out;
  }, [state.customers, state.inquiries, state.tasks, role, cfg, domains]);
  const query = useCallback((q: string): SearchResult[] => search(docs, q), [docs]);

  const switchRole = (key: string) => {
    businessStore.setState((s) => ({ ...s, roleKey: key }));
    const next = roleByKey(key);
    const l = leafForPath(pathname);
    if (l && !canSee(next, l.module)) navigate('/today');
  };

  const askSixth = useCallback((text: string) => {
    setDockOpen(true);
    setRequest({ text, nonce: Date.now() });
  }, []);
  const api = useMemo<ShellApi>(() => ({ askSixth, setSixthContext: setPageCtx, sixthEnabled: cfg.sixth.enabled }), [askSixth, cfg.sixth.enabled]);

  const context: RequestContext = pageCtx ?? { label: leaf?.label ?? 'Workspace', route: pathname };
  const suggestions = pageCtx?.recordId ? SUGGESTIONS.record : leaf?.module === 'reports' ? SUGGESTIONS.reports : SUGGESTIONS.default;
  const blocked = leaf && !moduleEnabled(cfg, leaf.module);
  const panelOpen = cfg.sixth.enabled && dockOpen && bp === 'desktop';
  // D-4: below 1280 px the open panel leaves too little room, so the nav
  // folds to icons unless the user expands it again. Tablet is always icons.
  const [navCollapsed, setNavCollapsed] = useNavCollapsed('sixth.px.business.nav-collapsed');
  const [keepExpanded, setKeepExpanded] = useState(false);
  useEffect(() => {
    if (!panelOpen) setKeepExpanded(false);
  }, [panelOpen]);
  const autoCollapsed = panelOpen && !wide && !keepExpanded;
  const collapsed = bp !== 'desktop' || navCollapsed || autoCollapsed;
  const onCollapsedChange = (next: boolean) => {
    if (bp !== 'desktop') return setNavOpen(true);
    if (!next && autoCollapsed) setKeepExpanded(true);
    setNavCollapsed(next);
  };
  const navState = bp === 'mobile' ? 'hidden' : collapsed ? 'collapsed' : 'expanded';
  // Page labels are hidden whenever the nav shows icons only, so the current
  // area's pages are also offered as a row of written links.
  const showChips = navState !== 'expanded' && !!currentVisible && currentVisible.items.length > 1;
  const chipsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    chipsRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [pathname, showChips]);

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
                  aria-current={pathname.startsWith(i.path) ? 'page' : undefined}
                  className="flex min-h-control w-full items-center justify-between rounded-control px-2 text-left text-body text-ink hover:bg-elevated aria-[current=page]:bg-accent-subtle aria-[current=page]:font-medium"
                  onClick={() => {
                    setNavOpen(false);
                    navigate(i.path);
                  }}
                >
                  {i.label}
                  {i.deferred && <span className="font-mono text-micro uppercase text-muted">Later</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  const roleSelect = (
    <Select aria-label="Viewing as role" value={role.key} onChange={(e) => switchRole(e.target.value)} className="h-control-sm text-caption">
      {ROLES.map((r) => (
        <option key={r.key} value={r.key}>
          {r.label}
        </option>
      ))}
    </Select>
  );

  return (
    <ShellCtx.Provider value={api}>
      <TenantTheme config={cfg} />
      <DensityProvider density="comfortable" className="flex h-full flex-col">
        <PreviewBanner />
        <div className="min-h-0 flex-1">
          <AppFrame
            navState={navState}
            panelState={panelOpen || (dockOpen && cfg.sixth.enabled) ? 'open' : 'closed'}
            sidebar={
              bp !== 'mobile' ? (
                <CollapsibleNav
                  items={navItems}
                  collapsed={collapsed}
                  onCollapsedChange={onCollapsedChange}
                  header={
                    collapsed ? (
                      <TenantMark brand={cfg.brand} />
                    ) : (
                      <div className="flex min-w-0 items-center gap-3">
                        <TenantMark brand={cfg.brand} />
                        <div className="min-w-0">
                          <div className="truncate text-body font-semibold text-ink">{cfg.brand.name}</div>
                          <div className="truncate text-caption text-muted">{cfg.brand.location}</div>
                        </div>
                      </div>
                    )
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
                      {bp === 'mobile' && <TenantMark brand={cfg.brand} />}
                    </>
                  ) : null
                }
                center={<SearchBox query={query} placeholder={bp === 'mobile' ? 'Search' : `Search ${cfg.terms.customers.toLowerCase()}, inquiries, tasks…`} />}
                end={
                  <>
                    <label className="hidden items-center gap-2 lg:flex">
                      <span className="whitespace-nowrap text-caption text-muted">Viewing as</span>
                      {roleSelect}
                    </label>
                    <Notifications />
                    <ThemeToggle />
                  </>
                }
              />
            }
            panel={
              cfg.sixth.enabled ? (
                <IntelligenceDock open={dockOpen} onOpenChange={setDockOpen} breakpoint={bp} subtitle={`${role.label} · ${context.label}`}>
                  <IntelligenceConsole
                    adapter={adapter}
                    actor={actor}
                    context={context}
                    suggestions={suggestions}
                    request={request}
                    onRequestAccess={({ capability, text }) => ({ message: requestAccess(role.person, role.label, capability?.label ?? 'this action', text) })}
                  />
                </IntelligenceDock>
              ) : undefined
            }
            bottomNav={bp === 'mobile' ? <BottomNav items={railItems.slice(0, 5).map((r) => ({ ...r, label: r.label.split(' ')[0] }))} /> : undefined}
          >
            {showChips && currentVisible && (
              <nav
                ref={chipsRef}
                aria-label={`${currentVisible.label} pages`}
                className="scroll-px-4 overflow-x-auto border-b border-line"
                onFocus={(e) => e.target.scrollIntoView({ inline: 'nearest', block: 'nearest' })}
              >
                <ul role="list" className="flex w-max gap-1 px-page py-2">
                  {currentVisible.items.map((i) => (
                    <li key={i.path}>
                      <NavLink
                        to={i.path}
                        className={({ isActive }) =>
                          cn(
                            'inline-flex min-h-control-sm items-center whitespace-nowrap rounded-full px-3 text-caption',
                            isActive ? 'bg-accent-subtle font-medium text-ink' : 'text-ink-strong hover:bg-elevated',
                          )
                        }
                      >
                        {i.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <DensityProvider density={densityFor(pathname)}>
              {blocked ? (
                <ReadingPage>
                  <p role="note" className="text-body text-ink-strong">
                    {leaf?.label} is turned off for this workspace in Configuration.
                  </p>
                </ReadingPage>
              ) : (
                children
              )}
            </DensityProvider>
            <Drawer open={navOpen} onClose={() => setNavOpen(false)} title={cfg.brand.name} side="left" width={300}>
              <label className="mb-5 flex flex-col gap-1.5 lg:hidden">
                <span className="text-caption text-muted">Viewing as</span>
                {roleSelect}
              </label>
              {fullNav}
            </Drawer>
          </AppFrame>
        </div>
      </DensityProvider>
    </ShellCtx.Provider>
  );
}

