import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  AppFrame,
  Avatar,
  BottomNav,
  CollapsibleNav,
  DensityProvider,
  Drawer,
  Icon,
  IconButton,
  IntelligenceDock,
  SearchBox,
  SixthMark,
  SixthWordmark,
  ThemeToggle,
  TopBar,
  cn,
  useBreakpoint,
  useMediaQuery,
  useNavCollapsed,
  type Density,
  type IconName,
  type NavItem,
  type SearchResult,
} from '@px/design-system';
import { search, type SearchDoc } from '@px/shared-capabilities';
import { actorFor, roleLabel } from '../config/capabilities';
import { ACCOUNT, ALL_PLACES, HUB_ICON, PLACES, PROTOTYPE } from '../config/nav';
import { STORAGE_FULL_MESSAGE, canSeeHub, usePersonal, useWriteError, visibleTo } from '../data/store';
import type { Hub, Member } from '../data/types';
import { SixthPanel } from '../sixth/SixthPanel';
import { Notifications } from './Notifications';

interface PersonalShellApi {
  me: Member;
  /** Opens Sixth and prepares a proposal for the request. */
  askSixth: (text: string) => void;
}

const ShellCtx = createContext<PersonalShellApi | null>(null);

export function usePersonalShell(): PersonalShellApi {
  const v = useContext(ShellCtx);
  if (!v) throw new Error('usePersonalShell outside PersonalShell');
  return v;
}

/** The acting member: the account owner unless Settings switched to another household member (simulation). */
export function useMe(): Member {
  return usePersonal((s) => s.members.find((m) => m.id === s.actingId) ?? s.members[0]);
}

export function useVisibleHubs(): Hub[] {
  const me = useMe();
  const list = usePersonal((s) => s.hubs);
  return useMemo(() => list.filter((h) => canSeeHub(me.id, h)).sort((a, b) => a.order - b.order), [list, me.id]);
}

/**
 * Sets the density on the document root as well, so dialogs, drawers and the
 * mobile Sixth sheet (portalled to body) size their controls the same way.
 */
export function useRootDensity(density: Density) {
  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
  }, [density]);
}

/** Drawer navigation on tablet and mobile: the same items as the desktop nav, as a plain list. */
function DrawerNav({ items, onNavigate }: { items: NavItem[]; onNavigate: () => void }) {
  const groups: { name?: string; items: NavItem[] }[] = [];
  for (const it of items) {
    const last = groups[groups.length - 1];
    if (last && last.name === it.group) last.items.push(it);
    else groups.push({ name: it.group, items: [it] });
  }
  return (
    <div className="flex flex-col gap-section">
      {groups.map((g, gi) => (
        <ul key={g.name ?? gi} role="list" aria-label={g.name} className="flex flex-col gap-1">
          {g.name && <li className="eyebrow pb-1 pl-3">{g.name}</li>}
          {g.items.map((it) => (
            <li key={it.key}>
              <NavLink
                to={it.to}
                onClick={onNavigate}
                aria-current={it.active ? 'page' : undefined}
                className={cn('flex min-h-control items-center gap-icon-label rounded-input px-3 text-body', it.active ? 'bg-accent-subtle font-medium text-ink' : 'text-ink-strong hover:bg-elevated')}
              >
                <Icon name={it.icon} size={20} className={it.active ? 'text-accent' : 'text-muted'} />
                <span className="min-w-0 flex-1 truncate">{it.label}</span>
                {it.badge ? <span className="font-mono text-micro text-muted tabular">{it.badge}</span> : null}
              </NavLink>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

const SUGGEST: { match: RegExp; items: string[] }[] = [
  { match: /^\/import/, items: ['Import the trash pickup schedule', 'Read the school newsletter and add the dates', 'Import dates from the scanned school newsletter'] },
  { match: /^\/follows/, items: ['Follow horror films at local theaters', 'Follow jazz concerts within 20 miles', 'Find 5K races within 25 miles'] },
  { match: /^\/library/, items: ['Create a hub for my book club', 'Set up hubs for running and money'] },
];
const DEFAULT_SUGGEST = ['Read the school newsletter and add the dates', 'Find 5K races within 25 miles', 'Remind me 3 days before Streamly renews', 'Spent $14 on lunch'];

/**
 * Personal shell: one written sidebar with the user's own Hubs, search over what
 * the acting member can see, in-app notifications, and Sixth as a right panel
 * (desktop) or sheet (mobile). Sixth never changes anything without a proposal.
 */
export function PersonalShell({ children }: { children: ReactNode }) {
  const bp = useBreakpoint();
  const { pathname } = useLocation();
  const s = usePersonal((x) => x);
  const me = useMe();
  const hubsVisible = useVisibleHubs();
  const actor = useMemo(() => actorFor(me), [me]);
  const [dockOpen, setDockOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [request, setRequest] = useState<{ text: string; nonce: number } | undefined>();

  const askSixth = useCallback((text: string) => {
    setDockOpen(true);
    setRequest({ text, nonce: Date.now() });
  }, []);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (dockOpen) {
      wasOpen.current = true;
      if (bp !== 'desktop') return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
        setDockOpen(false);
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('button[aria-label="Open Sixth"]')?.focus());
    }
  }, [dockOpen, bp]);

  const openCount = (hubId: string) => s.records.filter((r) => r.hubId === hubId && (r.type === 'task' || r.type === 'reminder') && !r.done && visibleTo(me.id, r, s.hubs)).length;

  const docs = useMemo<SearchDoc[]>(() => {
    const out: SearchDoc[] = [];
    for (const r of s.records) {
      if (!visibleTo(me.id, r, s.hubs)) continue;
      const hub = s.hubs.find((h) => h.id === r.hubId);
      out.push({ id: r.id, kind: r.type[0].toUpperCase() + r.type.slice(1), title: r.title, subtitle: hub?.name, href: `/hubs/${r.hubId}?record=${r.id}` });
    }
    for (const h of hubsVisible) out.push({ id: h.id, kind: 'Hub', title: h.name, href: `/hubs/${h.id}` });
    for (const f of s.follows.filter((f) => f.ownerId === me.id)) out.push({ id: f.id, kind: 'Follow', title: f.topic, href: '/follows' });
    for (const m of s.members) out.push({ id: m.id, kind: 'Household', title: m.name, subtitle: roleLabel(m), href: '/people' });
    for (const p of ALL_PLACES) out.push({ id: p.key, kind: 'Page', title: p.label, href: p.to });
    out.push({ id: 'today', kind: 'Page', title: 'Today', href: '/today' });
    return out;
  }, [s.records, s.hubs, s.follows, s.members, hubsVisible, me.id]);
  const query = useCallback((q: string): SearchResult[] => search(docs, q), [docs]);

  const hub = s.hubs.find((h) => pathname.startsWith(`/hubs/${h.id}`));
  const contextLabel = hub ? `${hub.name} Hub` : pathname.startsWith('/today') ? 'Today' : (ALL_PLACES.find((p) => pathname.startsWith(p.to))?.label ?? 'Personal');
  const suggestions = SUGGEST.find((x) => x.match.test(pathname))?.items ?? DEFAULT_SUGGEST;

  const at = (to: string) => pathname === to || pathname.startsWith(`${to}/`);
  const navItems: NavItem[] = [
    { key: 'today', label: 'Today', icon: 'today', to: '/today', active: at('/today') },
    ...hubsVisible.map((h) => ({ key: h.id, label: h.name, icon: HUB_ICON[h.template], to: `/hubs/${h.id}`, active: at(`/hubs/${h.id}`), badge: openCount(h.id) || undefined, group: 'Your Hubs' })),
    { key: 'add-hub', label: 'Add a Hub', icon: 'plus', to: '/library', group: 'Your Hubs' },
    ...PLACES.map((p) => ({ key: p.key, label: p.label, icon: p.icon, to: p.to, active: at(p.to), group: 'Places' })),
    ...ACCOUNT.map((p) => ({ key: p.key, label: p.label, icon: p.icon, to: p.to, active: at(p.to), group: 'You' })),
    { key: PROTOTYPE.key, label: PROTOTYPE.label, icon: PROTOTYPE.icon, to: PROTOTYPE.to, active: at(PROTOTYPE.to), group: 'Prototype' },
  ];

  const owner = s.members[0];
  const tier = s.plan.tier === 'free' ? 'Free' : s.plan.tier === 'trial' ? 'Trial' : 'Member';
  const profile = (
    <div className="flex min-h-control items-center gap-3 rounded-input">
      <Avatar name={me.name} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-caption font-medium text-ink">{me.name}</span>
        <span className="block truncate text-micro text-muted">
          <span className="capitalize">{roleLabel(me)}</span> · {tier}
        </span>
      </span>
    </div>
  );

  const wide = useMediaQuery('(min-width: 1280px)');
  const [navCollapsed, setNavCollapsed] = useNavCollapsed('sixth.px.personal.nav-collapsed');
  const [keepExpanded, setKeepExpanded] = useState(false);
  useEffect(() => {
    if (!dockOpen) setKeepExpanded(false);
  }, [dockOpen]);
  const autoCollapsed = dockOpen && !wide && !keepExpanded;
  const collapsed = navCollapsed || autoCollapsed;
  const onCollapsedChange = (next: boolean) => {
    if (!next && autoCollapsed) setKeepExpanded(true);
    setNavCollapsed(next);
  };

  const sidebar = (
    <CollapsibleNav
      items={navItems}
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      header={
        collapsed ? (
          <SixthMark size={28} title="sixth. Personal" />
        ) : (
          <div>
            <SixthWordmark className="text-h2 leading-none" />
            <div className="mt-1 font-mono text-micro uppercase tracking-[0.1em] text-muted">Personal · working name</div>
          </div>
        )
      }
      footer={collapsed ? <Avatar name={me.name} size={32} /> : profile}
    />
  );

  const bottomItems = [
    { key: 'today', label: 'Today', icon: 'today' as IconName, to: '/today', active: pathname.startsWith('/today') },
    { key: 'hubs', label: 'Hubs', icon: 'hub' as IconName, to: hubsVisible[0] ? `/hubs/${hubsVisible[0].id}` : '/library', active: pathname.startsWith('/hubs') },
    { key: 'library', label: 'Library', icon: 'library' as IconName, to: '/library', active: pathname.startsWith('/library') },
    { key: 'people', label: 'People', icon: 'users' as IconName, to: '/people', active: pathname.startsWith('/people') },
  ];

  useRootDensity('comfortable');

  return (
    <ShellCtx.Provider value={{ me, askSixth }}>
      <DensityProvider density="comfortable" className="h-full">
      <AppFrame
        navState={bp === 'desktop' ? (collapsed ? 'collapsed' : 'expanded') : 'hidden'}
        panelState={dockOpen ? 'open' : 'closed'}
        sidebar={bp === 'desktop' ? sidebar : undefined}
        topbar={
          <>
            <TopBar
              className="border-b-0"
              start={
                bp !== 'desktop' ? (
                  <>
                    <IconButton icon="menu" label="Open navigation" onClick={() => setNavOpen(true)} />
                    <SixthWordmark className="text-h3 leading-none" />
                  </>
                ) : null
              }
              center={
                /* SearchBox reserves 56px on the right for its "/" hint, which is hidden below 640px. */
                <div className="flex w-full justify-center max-sm:[&_input]:pr-3">
                  <SearchBox query={query} placeholder={bp === 'mobile' ? 'Search' : 'Search Hubs, records, follows, people…'} />
                </div>
              }
              end={
                <>
                  <Notifications />
                  <ThemeToggle />
                </>
              }
            />
            {me.id !== owner?.id && (
              <div role="note" className="flex flex-wrap items-center justify-center gap-x-2 border-b border-line bg-accent-subtle px-4 text-caption text-ink">
                <Icon name="user" size={16} />
                Viewing as {me.name} ({roleLabel(me)}) — simulated.
                <Link to="/settings#acting" className="inline-flex min-h-control-sm items-center font-medium text-accent underline">
                  Switch back
                </Link>
              </div>
            )}
            <StorageFullBanner />
          </>
        }
        panel={
          <IntelligenceDock open={dockOpen} onOpenChange={setDockOpen} breakpoint={bp} subtitle={`${me.name.split(' ')[0]} · ${contextLabel}`}>
            <SixthPanel actor={actor} context={{ label: contextLabel, route: pathname, recordId: hub?.id }} request={request} suggestions={suggestions} autoFocus onClose={() => bp !== 'desktop' && setDockOpen(false)} />
          </IntelligenceDock>
        }
        bottomNav={bp === 'mobile' ? <BottomNav items={bottomItems} /> : undefined}
      >
        {children}
        <Drawer open={navOpen} onClose={() => setNavOpen(false)} title="sixth." side="left" width={300}>
          <DrawerNav items={navItems} onNavigate={() => setNavOpen(false)} />
          <div className="mt-section border-t border-line pt-3">{profile}</div>
        </Drawer>
      </AppFrame>
      </DensityProvider>
    </ShellCtx.Provider>
  );
}

/** Shown while the latest write was refused; clears on the next write that saves. */
function StorageFullBanner() {
  const error = useWriteError();
  const [hidden, setHidden] = useState<string | null>(null);
  useEffect(() => {
    if (!error) setHidden(null);
  }, [error]);
  if (!error || hidden === error) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-bad/50 bg-bad/10 px-4 py-1 text-caption text-bad-text">
      <Icon name="alert" size={16} />
      <span className="max-w-reading">{error === 'quota' ? STORAGE_FULL_MESSAGE : "This browser isn't saving the prototype's data, so changes last only until you reload."}</span>
      <Link to="/settings" className="inline-flex min-h-control-sm items-center font-medium underline">
        Settings
      </Link>
      <button type="button" className="inline-flex min-h-control-sm items-center font-medium underline" onClick={() => setHidden(error)}>
        Dismiss
      </button>
    </div>
  );
}
