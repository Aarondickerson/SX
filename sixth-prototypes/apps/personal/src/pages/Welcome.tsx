import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Field, Icon, Input, SimulatedTag, SixthWordmark, ThemeToggle, useAnnouncer } from '@px/design-system';
import { loadDemo, patch } from '../data/store';

const PREVIEW = [
  { icon: 'hub' as const, title: 'Hubs shaped around your life', body: 'Running, household, school, money — Sixth proposes them from a few answers; you approve, change or remove each.' },
  { icon: 'calendar' as const, title: 'One set of records, five views', body: 'List, board, calendar, agenda and widget all show the same items. Nothing is copied.' },
  { icon: 'users' as const, title: 'Private by default, shared on purpose', body: 'Invite the people you live with. Private records stay yours; there is no public profile or feed.' },
  { icon: 'sparkle' as const, title: 'Sixth proposes, you decide', body: 'Sixth reads schedules and newsletters and shows exactly what it will add before anything changes.' },
];

/** Pre-account preview and simulated account creation (P04-D05: account required, no card for free). */
export function WelcomePage() {
  const navigate = useNavigate();
  const { announce } = useAnnouncer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const nameErr = tried && !name.trim() ? 'Enter your name.' : undefined;
  const emailErr = tried && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter an email like you@example.test.' : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    const now = new Date().toISOString();
    patch((s) => ({
      ...s,
      account: { status: 'created', name: name.trim(), email: email.trim(), createdAt: now },
      onboarding: { ...s.onboarding, status: 'in_progress', step: 0, startedAt: now },
      actingId: 'mem_me',
      members: [{ id: 'mem_me', name: name.trim(), role: 'owner', status: 'active', contact: email.trim(), createdAt: now }],
    }));
    announce('Account created (simulated). Nothing was sent.', { tone: 'good' });
    navigate('/onboarding');
  };

  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex max-w-[1080px] items-center justify-between px-5 py-5 md:px-10">
        <SixthWordmark className="text-[26px] leading-none" />
        <ThemeToggle />
      </header>
      <main id="main" className="mx-auto grid max-w-[1080px] gap-10 px-5 pb-20 pt-4 md:grid-cols-[1.15fr_1fr] md:px-10 md:pt-10">
        <section aria-labelledby="welcome-title">
          <p className="eyebrow">Personal · working name</p>
          <h1 id="welcome-title" className="mt-2 text-[38px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink md:text-[48px]">
            Your life, organized around you.
          </h1>
          <p className="mt-4 max-w-prose text-[16px] text-ink-strong">Tell Sixth what you’re juggling. In a couple of minutes you’ll have Hubs for it and a Today that only shows what matters.</p>
          <ul role="list" className="mt-8 grid gap-4 sm:grid-cols-2">
            {PREVIEW.map((p) => (
              <li key={p.title} className="rounded-card border border-line bg-surface p-4">
                <Icon name={p.icon} size={20} className="text-accent" />
                <h2 className="mt-2 text-[15px] font-semibold text-ink">{p.title}</h2>
                <p className="mt-1 text-[13px] text-ink-strong">{p.body}</p>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="create-title" className="h-fit rounded-card border border-line bg-surface p-5 shadow-pop md:p-6">
          <div className="flex items-center justify-between">
            <h2 id="create-title" className="text-[20px] font-semibold text-ink">
              Create your account
            </h2>
            <SimulatedTag>Simulated</SimulatedTag>
          </div>
          <p className="mt-1 text-[13px] text-muted">Free. No card needed. Nothing is sent — this prototype has no real sign-up.</p>
          <form onSubmit={submit} noValidate className="mt-5 flex flex-col gap-4">
            <Field label="Your name" error={nameErr}>
              {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" placeholder="Jordan Avery" />}
            </Field>
            <Field label="Email" hint="Use a made-up address, e.g. you@example.test" error={emailErr}>
              {(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" placeholder="you@example.test" />}
            </Field>
            <Button type="submit" variant="primary" className="h-12">
              Create account and start
            </Button>
          </form>
          <div className="mt-6 border-t border-line pt-4">
            <p className="text-[13px] text-ink-strong">Just looking around?</p>
            <Button
              variant="quiet"
              className="mt-1 px-0"
              onClick={() => {
                loadDemo();
                announce('Loaded the demo household (synthetic).', { tone: 'good' });
                navigate('/today');
              }}
            >
              Explore the demo household →
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
