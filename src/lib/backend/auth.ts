/**
 * Supabase Auth wrapper (Task 1.4) — used only when VITE_DATA_BACKEND=supabase.
 *
 * The local demo keeps its mock session; this module is the real-session path.
 * It exposes just what the app needs: email/password sign-in, sign-out, the
 * current session, and an auth-state subscription. RLS is enforced server-side
 * regardless of anything the client does here.
 */
import { getSupabaseClient } from './client';

export interface AuthUser {
  id: string;
  email: string;
}

/** Sign in a synthetic user with email + password. Throws on failure. */
export async function signIn(email: string, password: string): Promise<AuthUser> {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(error.message);
  const u = data.user;
  if (!u) throw new Error('Sign-in returned no user');
  return { id: u.id, email: u.email ?? email };
}

export async function signOut(): Promise<void> {
  await getSupabaseClient().auth.signOut();
}

/** The current authenticated user, or null when signed out. */
export async function currentUser(): Promise<AuthUser | null> {
  const { data } = await getSupabaseClient().auth.getSession();
  const u = data.session?.user;
  return u ? { id: u.id, email: u.email ?? '' } : null;
}

/** Subscribe to sign-in/sign-out; returns an unsubscribe function. */
export function onAuthChange(cb: (user: AuthUser | null) => void): () => void {
  const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
    const u = session?.user;
    cb(u ? { id: u.id, email: u.email ?? '' } : null);
  });
  return () => data.subscription.unsubscribe();
}
