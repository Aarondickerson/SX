import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
import { IntelligenceConsole } from '@px/intelligence-adapter';
import { search, type SearchDoc } from '@px/shared-capabilities';
import { actorFor } from '../config/capabilities';
import { personalIntelligence } from '../config/intelligence';
import { HUB_ICON, PLACES, SETTINGS } from '../config/nav';
import { usePersonal, visibleTo } from '../data/store';
import type { Member } from '../data/types';

interface PersonalShellApi {
  me: Member;
  /** Opens Sixth and runs the request. */
  askSixth: (text: string) => void;
}

const ShellCtx = createContext<PersonalShellApi | null>(null);

export function usePersonalShell(): PersonalShellApi {
  const v = useContext(ShellCtx);
  if (!v) throw new Error('usePersonalShell outside PersonalShell');
  return v;
}

function SideLink({ to, label, icon, badge, onNavigate }: { to: string; label: string; icon: IconName; badge?: number; onNavigate?: () => void }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'relative flex min-h-11 items-center gap-3 rounded-input px-3 text-[14px] transition-colors duration-quick',
          isActive ? 'bg-accent-subtle font-medium text-ink' : 'text-ink-strong hover:bg-elevated',
        )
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

/**
 * Personal shell: a calm consumer layout — one written sidebar (no icon rail,
 * no Business domains), the user's own Hubs, and Sixth as a floating button
 * that opens a right panel on desktop and a sheet on mobile.
 */
export function PersonalShell({ children }: { children: ReactNode }) {
  const bp = useBreakpoint();
  const { pathname } = useLocation();
  const s = usePersonal((x) => x);
  const me = s.members.find((m) => m.id === s.profile.id) ?? s.members[0];
  const actor = useMemo(() => actorFor(me), [me]);
  const [dockOpen, setDockOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [request, setRequest] = useState<{ text: string; nonce: number } | undefined>();

  const askSixth = useCallback((text: string) => {
    setDockOpen(true);
    setRequest({ text, nonce: Date.now() });
  }, []);

  const openCount = (hubId: string) => s.records.filter((r) => r.hubId === hubId && r.type === 'task' && !r.done && visibleTo(me.id, r)).length;

  const docs = useMemo<SearchDoc[]>(() => {
    const out: SearchDoc[] = [];
    for (const r of s.records) {
      if (!visibleTo(me.id, r)) continue;
      const hub = s.hubs.find((h) => h.id === r.hubId);
      out.push({ id: r.id, kind: r.type[0].toUpperCase() + r.type.slice(1), title: r.title, subtitle: hub?.name, href: `/hubs/${r.hubId}` });
    }
    for (const h of s.hubs) out.push({ id: h.id, kind: 'Hub', title: h.name, href: `/hubs/${h.id}` });
    for (const p of [...PLACES, SETTINGS]) out.push({ id: p.key, kind: 'Page', title: p.label, href: p.to });
    return out;
  }, [s.records, s.hubs, me.id]);
  const query = useCallback((q: string): SearchResult[] => search(docs, q), [docs]);

  const hubLabel = s.hubs.find((h) => pathname.startsWith(`/hubs/${h.id}`))?.name;
  const contextLabel = hubLabel ? `${hubLabel} Hub` : pathname.startsWith('/today') ? 'Today' : 'Personal';

  const nav = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-6">
      <ul role="list" className="flex flex-col gap-0.5">
        <li>
          <SideLink to="/today" label="Today" icon="today" onNavigate={onNavigate} />
        </li>
      </ul>
      <div>
        <div className="eyebrow mb-1.5 px-3">Hubs</div>
        <ul role="list" className="flex flex-col gap-0.5">
          {s.hubs.map((h) => (
            <li key={h.id}>
              <SideLink to={`/hubs/${h.id}`} label={h.name} icon={HUB_ICON[h.kind]} badge={openCount(h.id)} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>
      <ul role="list" className="flex flex-col gap-0.5">
        {PLACES.map((p) => (
          <li key={p.key}>
            <SideLink to={p.to} label={p.label} icon={p.icon} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </div>
  );

  const profile = (
    <NavLink
      to={SETTINGS.to}
      className="flex min-h-12 items-center gap-3 rounded-input px-2 hover:bg-elevated"
      aria-label={`Settings — signed in as ${me.name}`}
    >
      <Avatar name={me.name} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-ink">{me.name}</span>
        <span className="block truncate text-xs text-muted">
          {me.role === 'owner' ? 'Household owner' : me.role === 'child' ? 'Child (simulated)' : 'Adult'} · {s.plan.tier === 'free' ? 'Free plan' : 'Member'}
        </span>
      </span>
      <Icon name="admin" size={17} className="text-muted" />
    </NavLink>
  );

  const sidebar = (
    <nav aria-label="Primary" className="flex w-[248px] shrink-0 flex-col border-r border-line bg-surface px-3 pb-3 pt-5">
      <div className="mb-6 px-3">
        <SixthWordmark className="text-[26px] leading-none" />
        <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">Personal · working name</div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{nav()}</div>
      <div className="mt-3 border-t border-line pt-3">{profile}</div>
    </nav>
  );

  const firstHub = s.hubs[0];
  const bottomItems = [
    { key: 'today', label: 'Today', icon: 'today' as IconName, to: '/today', active: pathname.startsWith('/today') },
    { key: 'hubs', label: 'Hubs', icon: 'hub' as IconName, to: firstHub ? `/hubs/${firstHub.id}` : '/today', active: pathname.startsWith('/hubs') },
    { key: 'library', label: 'Library', icon: 'library' as IconName, to: '/library', active: pathname.startsWith('/library') },
    { key: 'people', label: 'People', icon: 'users' as IconName, to: '/people', active: pathname.startsWith('/people') },
  ];

  return (
    <ShellCtx.Provider value={{ me, askSixth }}>
      <AppFrame
        sidebar={bp === 'desktop' ? sidebar : undefined}
        topbar={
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
            center={<SearchBox query={query} placeholder={bp === 'mobile' ? 'Search' : 'Search your Hubs, notes, reminders…'} />}
            end={
<ThemeToggle />
            }
          />
        }
        panel={
          <IntelligenceDock open={dockOpen} onOpenChange={setDockOpen} breakpoint={bp} subtitle={`${me.name.split(' ')[0]} · ${contextLabel}`}>
            <IntelligenceConsole
              adapter={personalIntelligence}
              actor={actor}
              context={{ label: contextLabel, route: pathname }}
              request={request}
              placeholder="Ask Sixth to set something up…"
              suggestions={['Remind me to stretch tonight', 'Import the trash pickup schedule', 'Add pay the water bill tomorrow', 'Follow jazz concerts nearby']}
            />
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
