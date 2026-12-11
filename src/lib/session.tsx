import {
  createContext,
  useCallback,
  useContext,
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
import type { ID, Location, ModuleKey, Session, User } from './types';

const SKEY = 'wfd-connect:session:v1';

interface SessionCtx {
  session: Session | null;
  user: User | null;
  /** Active location object, or null when "All locations". */
  location: Location | null;
  locationId: ID | 'all' | null;
  /** Locations this user may access. */
  availableLocations: Location[];
  canAllLocations: boolean;
  login: (userId: ID) => void;
  completeMfa: () => void;
  logout: () => void;
  setLocation: (id: ID | 'all') => void;
  switchUser: (id: ID) => void;
  canAccess: (module: ModuleKey) => boolean;
  moduleAvailable: (module: ModuleKey) => boolean;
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
  const [session, setSession] = useState<Session | null>(read);

  const update = useCallback((next: Session | null) => {
    write(next);
    setSession(next);
  }, []);

  const user = useMemo(
    () => USERS.find((u) => u.id === session?.userId) ?? null,
    [session?.userId],
  );

  const availableLocations = useMemo(
    () => LOCATIONS.filter((l) => user?.locationIds.includes(l.id)),
    [user],
  );

  const canAllLocations = !!user && !!ROLES[user.role].allLocations;

  const location = useMemo(() => {
    if (!session || session.locationId === 'all' || !session.locationId) return null;
    return LOCATIONS.find((l) => l.id === session.locationId) ?? null;
  }, [session]);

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

  const logout = useCallback(() => update(null), [update]);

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
      const mods = ROLES[user.role].modules;
      return mods === '*' || mods.includes(module);
    },
    [user],
  );

  const moduleAvailable = useCallback(
    (module: ModuleKey) => AVAILABLE_MODULES[module],
    [],
  );

  const value: SessionCtx = {
    session,
    user,
    location,
    locationId: session?.locationId ?? null,
    availableLocations,
    canAllLocations,
    login,
    completeMfa,
    logout,
    setLocation,
    switchUser,
    canAccess,
    moduleAvailable,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

export { DEFAULT_USER_ID };
