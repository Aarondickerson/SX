import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  AVAILABLE_MODULES,
  DEFAULT_USER_ID,
  LOCATIONS,
  ROLES,
  USERS,
} from './config';
import type { Capability, ID, Location, ModuleKey, RoleKey, Session, User } from './types';
import { isSupabaseBackend } from './backend/env';

const SKEY = 'wfd-connect:session:v1';

/** Server-derived identity (Supabase mode only). Null in the local demo. */
interface RemoteContext {
  user: User;
  locations: Location[];
}

interface SessionCtx {
  session: Session | null;
  user: User | null;
  /** Active location object, or null when "All locations". */
  location: Location | null;
  locationId: ID | 'all' | null;
  /** Locations this user may access. */
  availableLocations: Location[];
  canAllLocations: boolean;
  /** 'local' = demo mock; 'supabase' = real auth + server authorization. */
  authMode: 'local' | 'supabase';
  /** Supabase email/password sign-in (no-op in local mode). */
  signIn: (email: string, password: string) => Promise<void>;
  login: (userId: ID) => void;
  completeMfa: () => void;
  logout: () => void;
  setLocation: (id: ID | 'all') => void;
  switchUser: (id: ID) => void;
  canAccess: (module: ModuleKey) => boolean;
  moduleAvailable: (module: ModuleKey) => boolean;
  /** Privileged action capability check (UI reflection of server authz). */
  can: (capability: Capability) => boolean;
}

const Ctx = createContext<SessionCtx | null>(null);

function read(): Session | null {
  try {
    const raw = localStorage.getItem(SKEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}
function write(s: Session | null) {
  if (s) localStorage.setItem(SKEY, JSON.stringify(s));
  else localStorage.removeItem(SKEY);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const supabase = isSupabaseBackend();
  const [session, setSession] = useState<Session | null>(read);
  const [remote, setRemote] = useState<RemoteContext | null>(null);

  const update = useCallback((next: Session | null) => {
    write(next);
    setSession(next);
  }, []);

  // ── Supabase mode: resolve the signed-in user's membership + locations ─────
  const loadRemoteContext = useCallback(async (): Promise<RemoteContext | null> => {
    const { currentUser, getMyMembership, listLocations } = await import('./backend');
    const authUser = await currentUser();
    if (!authUser) return null;
    const membership = await getMyMembership();
    if (!membership) return null;
    const locRows = await listLocations();
    const locations: Location[] = locRows.map((l) => ({
      id: l.id,
      name: l.name,
      short: l.name.slice(0, 3).toUpperCase(),
      address: '',
      timezone: 'America/Chicago',
    }));
    const roleKey = membership.role_key as RoleKey;
    const locationIds = membership.all_locations
      ? locations.map((l) => l.id)
      : membership.location_ids;
    const user: User = {
      id: membership.user_id,
      name: authUser.email,
      initials: authUser.email.slice(0, 2).toUpperCase(),
      email: authUser.email,
      title: ROLES[roleKey]?.label ?? roleKey,
      role: roleKey,
      locationIds,
    };
    return { user, locations };
  }, []);

  // On mount (supabase mode), rehydrate the server identity if already signed in.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    void loadRemoteContext().then((ctx) => {
      if (!cancelled) setRemote(ctx);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, loadRemoteContext]);

  const localUser = useMemo(
    () => USERS.find((u) => u.id === session?.userId) ?? null,
    [session?.userId],
  );
  const user = supabase ? remote?.user ?? null : localUser;

  const availableLocations = useMemo(() => {
    if (supabase) return remote?.locations ?? [];
    return LOCATIONS.filter((l) => localUser?.locationIds.includes(l.id));
  }, [supabase, remote, localUser]);

  const canAllLocations = !!user && !!ROLES[user.role]?.allLocations;

  const location = useMemo(() => {
    if (!session || session.locationId === 'all' || !session.locationId) return null;
    return availableLocations.find((l) => l.id === session.locationId) ?? null;
  }, [session, availableLocations]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) return;
      const { signIn: authSignIn } = await import('./backend');
      await authSignIn(email, password);
      const ctx = await loadRemoteContext();
      setRemote(ctx);
      const loc =
        ctx && ctx.user.locationIds.length === 1 ? ctx.user.locationIds[0] : null;
      update({
        userId: ctx?.user.id ?? '',
        locationId: loc,
        authedAt: new Date().toISOString(),
        mfaVerified: true,
      });
    },
    [supabase, loadRemoteContext, update],
  );

  const login = useCallback(
    (userId: ID) => {
      const u = USERS.find((x) => x.id === userId);
      const loc = u && u.locationIds.length === 1 ? u.locationIds[0] : null;
      update({
        userId,
        locationId: loc,
        authedAt: new Date().toISOString(),
        mfaVerified: false,
      });
    },
    [update],
  );

  const completeMfa = useCallback(() => {
    setSession((s) => {
      if (!s) return s;
      const next = { ...s, mfaVerified: true };
      write(next);
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    if (supabase) {
      void import('./backend').then(({ signOut }) => signOut());
      setRemote(null);
    }
    update(null);
  }, [supabase, update]);

  const setLocation = useCallback((id: ID | 'all') => {
    setSession((s) => {
      if (!s) return s;
      const next = { ...s, locationId: id };
      write(next);
      return next;
    });
  }, []);

  const switchUser = useCallback(
    (id: ID) => {
      const u = USERS.find((x) => x.id === id);
      const loc = u && u.locationIds.length === 1 ? u.locationIds[0] : null;
      update({
        userId: id,
        locationId: loc,
        authedAt: new Date().toISOString(),
        mfaVerified: true,
      });
    },
    [update],
  );

  const canAccess = useCallback(
    (module: ModuleKey) => {
      if (!user) return false;
      const mods = ROLES[user.role]?.modules;
      return mods === '*' || !!mods?.includes(module);
    },
    [user],
  );

  const moduleAvailable = useCallback(
    (module: ModuleKey) => AVAILABLE_MODULES[module],
    [],
  );

  // Capability check. Server authorization remains authoritative; this only
  // mirrors it so the UI can hide/disable privileged actions the role lacks.
  const can = useCallback(
    (capability: Capability) => {
      if (!user) return false;
      const caps = ROLES[user.role]?.capabilities;
      return caps === '*' || !!caps?.includes(capability);
    },
    [user],
  );

  const value: SessionCtx = {
    session,
    user,
    location,
    locationId: session?.locationId ?? null,
    availableLocations,
    canAllLocations,
    authMode: supabase ? 'supabase' : 'local',
    signIn,
    login,
    completeMfa,
    logout,
    setLocation,
    switchUser,
    canAccess,
    moduleAvailable,
    can,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

export { DEFAULT_USER_ID };
