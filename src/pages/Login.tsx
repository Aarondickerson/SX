import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo, PoweredBy } from '@/components/ui/Logo';
import { Button, Field, Input } from '@/components/ui/primitives';
import { Icon } from '@/components/icons';
import { useSession } from '@/lib/session';
import { useBrand } from '@/lib/brand';
import { DEFAULT_USER_ID } from '@/lib/config';

export default function Login() {
  const { login, completeMfa, session, authMode, signIn } = useSession();
  const { brand } = useBrand();
  const nav = useNavigate();
  const [step, setStep] = useState<'creds' | 'mfa'>('creds');
  const [email, setEmail] = useState('aadi@woodlandsfamilydental.com');
  const [password, setPassword] = useState('demo');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitCreds(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }
    setError('');
    if (authMode === 'supabase') {
      // Real Supabase Auth: the session + tenant/role come from the server.
      setBusy(true);
      try {
        await signIn(email, password);
        nav('/select-location');
      } catch {
        setError('Sign-in failed. Check your email and password.');
      } finally {
        setBusy(false);
      }
      return;
    }
    login(DEFAULT_USER_ID);
    setStep('mfa');
  }

  function submitMfa(e: React.FormEvent) {
    e.preventDefault();
    if (code.replace(/\D/g, '').length < 6) {
      setError('Enter the 6-digit code from your authenticator.');
      return;
    }
    setError('');
    completeMfa();
    const u = session;
    // single-location users skip the selector
    nav(u && u.locationId ? '/home' : '/select-location');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo size={46} />
          <p className="text-sm text-ink-sec">{brand.tagline}</p>
        </div>

        <div className="card p-6">
          {step === 'creds' ? (
            <form onSubmit={submitCreds} className="flex flex-col gap-4">
              <Field label="Work email">
                <Input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@woodlandsfamilydental.com"
                />
              </Field>
              <Field label="Password">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </Field>
              {error && <p className="text-sm text-bad-text">{error}</p>}
              <Button type="submit" size="lg" block disabled={busy} trailing={<Icon.arrow size={16} />}>
                {busy ? 'Signing in…' : 'Continue'}
              </Button>
              <button type="button" className="text-center text-sm text-ink-sec hover:text-ink-pri">
                Forgot password?
              </button>
            </form>
          ) : (
            <form onSubmit={submitMfa} className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-xl bg-plum-dim p-3">
                <Icon.lock size={18} className="text-plum-bright" />
                <p className="text-sm text-ink-pri">
                  Two-step verification is on. Enter the 6-digit code from your authenticator app.
                </p>
              </div>
              <Field label="Verification code">
                <Input
                  inputMode="numeric"
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123 456"
                  className="tracking-[0.3em]"
                />
              </Field>
              {error && <p className="text-sm text-bad-text">{error}</p>}
              <Button type="submit" size="lg" block>
                Verify &amp; sign in
              </Button>
              <button
                type="button"
                className="text-center text-sm text-ink-sec hover:text-ink-pri"
                onClick={() => setStep('creds')}
              >
                Back
              </button>
            </form>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center">
          <PoweredBy />
        </div>
      </div>
    </div>
  );
}
