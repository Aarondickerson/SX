import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  AppFrame,
  Avatar,
  BottomNav,
  Drawer,
  Icon,
  IconButton,
  IntelligenceDock,
  SearchBox,
  SixthWordmark,
  ThemeToggle,
  TopBar,
  cn,
  useBreakpoint,
  type IconName,
  type SearchResult,
} from '@px/design-system';
import { search, type SearchDoc } from '@px/shared-capabilities';
import { actorFor, roleLabel } from '../config/capabilities';
import { ACCOUNT, ALL_PLACES, HUB_ICON, PLACES, PROTOTYPE } from '../config/nav';
import { canSeeHub, usePersonal, visibleTo } from '../data/store';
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

function SideLink({ to, label, icon, badge, onNavigate }: { to: string; label: string; icon: IconName; badge?: number; onNavigate?: () => void }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn('relative flex min-h-11 items-center gap-3 rounded-input px-3 text-[14px] transition-colors duration-quick', isActive ? 'bg-accent-subtle font-medium text-ink' : 'text-ink-strong hover:bg-elevated')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span aria-hidden="true" className="absolute -left-2 top-2.5 h-6 w-[3px] rounded-r bg-accent" />}
          <Icon name={icon} size={19} className={isActive ? 'text-accent' : 'text-muted'} />
          <span className="flex-1 truncate">{label}</span>
          {badge ? (
            <span className="font-mono text-[11px] text-muted tabular" aria-label={`${badge} open`}>
              {badge}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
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

  const nav = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-5">
      <ul role="list" className="flex flex-col gap-0.5">
        <li>
          <SideLink to="/today" label="Today" icon="today" onNavigate={onNavigate} />
        </li>
      </ul>
      <div>
        <div className="mb-1.5 flex items-center justify-between px-3">
          <span className="eyebrow">Hubs</span>
          <Link to="/library" onClick={onNavigate} className="rounded-control px-1 text-xs font-medium text-accent hover:underline" aria-label="Add a Hub">
            + Add
          </Link>
        </div>
        {hubsVisible.length === 0 ? (
          <p className="px-3 text-xs text-muted">No Hubs yet.</p>
        ) : (
          <ul role="list" aria-label="Your Hubs" className="flex flex-col gap-0.5">
            {hubsVisible.map((h) => (
              <li key={h.id}>
                <SideLink to={`/hubs/${h.id}`} label={h.name} icon={HUB_ICON[h.template]} badge={openCount(h.id)} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <ul role="list" className="flex flex-col gap-0.5">
        {PLACES.map((p) => (
          <li key={p.key}>
            <SideLink to={p.to} label={p.label} icon={p.icon} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
      <div>
        <div className="eyebrow mb-1.5 px-3">You</div>
        <ul role="list" className="flex flex-col gap-0.5">
          {ACCOUNT.map((p) => (
            <li key={p.key}>
              <SideLink to={p.to} label={p.label} icon={p.icon} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <div className="eyebrow mb-1.5 px-3">Prototype</div>
        <SideLink to={PROTOTYPE.to} label={PROTOTYPE.label} icon={PROTOTYPE.icon} onNavigate={onNavigate} />
      </div>
    </div>
  );

  const owner = s.members[0];
  const profile = (
    <div className="flex min-h-12 items-center gap-3 rounded-input px-2">
      <Avatar name={me.name} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-ink">{me.name}</span>
        <span className="block truncate text-xs text-muted">
                  <span className="capitalize">{roleLabel(me)}</span> · {s.plan.tier === 'free' ? 'Free' : s.plan.tier === 'trial' ? 'Trial' : 'Member'}
        </span>
      </span>
    </div>
  );

  const sidebar = (
    <nav aria-label="Primary" className="flex w-[248px] shrink-0 flex-col border-r border-line bg-surface px-3 pb-3 pt-5">
      <div className="mb-5 px-3">
        <SixthWordmark className="text-[26px] leading-none" />
        <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Personal · working name</div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{nav()}</div>
      <div className="mt-3 border-t border-line pt-3">{profile}</div>
    </nav>
  );

  const bottomItems = [
    { key: 'today', label: 'Today', icon: 'today' as IconName, to: '/today', active: pathname.startsWith('/today') },
    { key: 'hubs', label: 'Hubs', icon: 'hub' as IconName, to: hubsVisible[0] ? `/hubs/${hubsVisible[0].id}` : '/library', active: pathname.startsWith('/hubs') },
    { key: 'library', label: 'Library', icon: 'library' as IconName, to: '/library', active: pathname.startsWith('/library') },
    { key: 'people', label: 'People', icon: 'users' as IconName, to: '/people', active: pathname.startsWith('/people') },
  ];

  return (
    <ShellCtx.Provider value={{ me, askSixth }}>
      <AppFrame
        sidebar={bp === 'desktop' ? sidebar : undefined}
        topbar={
          <>
            <TopBar
              className="border-b-0"
              start={
                bp !== 'desktop' ? (
                  <>
                    <IconButton icon="menu" label="Open navigation" onClick={() => setNavOpen(true)} />
                    <SixthWordmark className="text-[20px] leading-none" />
                  </>
                ) : null
              }
              center={<SearchBox query={query} placeholder={bp === 'mobile' ? 'Search' : 'Search Hubs, records, follows, people…'} />}
              end={
                <>
                  <Notifications />
                  <ThemeToggle />
                </>
              }
            />
            {me.id !== owner?.id && (
              <div role="note" className="flex items-center justify-center gap-2 border-b border-line bg-accent-subtle px-4 py-1.5 text-[13px] text-ink">
                <Icon name="user" size={15} />
                Viewing as {me.name} ({roleLabel(me)}) — simulated.
                <Link to="/settings#acting" className="font-medium text-accent underline">
                  Switch back
                </Link>
              </div>
            )}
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
          {nav(() => setNavOpen(false))}
          <div className="mt-6 border-t border-line pt-3">{profile}</div>
        </Drawer>
      </AppFrame>
    </ShellCtx.Provider>
  );
}
