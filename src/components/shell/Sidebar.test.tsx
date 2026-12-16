import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BrandProvider } from '@/lib/brand';
import { ROLES, AVAILABLE_MODULES } from '@/lib/config';
import type { Capability, ModuleKey } from '@/lib/types';

// Configurable session mock so one spec file can exercise multiple roles.
let mockSession: Record<string, unknown>;
vi.mock('@/lib/session', () => ({
  useSession: () => mockSession,
}));

function sessionFor(role: 'workspace_admin' | 'front_office') {
  const def = ROLES[role];
  const mods = def.modules;
  const caps = def.capabilities;
  return {
    user: { id: 'u1', name: 'Aadi Dickerson', initials: 'AD', role },
    canAccess: (m: ModuleKey) => mods === '*' || mods.includes(m),
    moduleAvailable: (k: ModuleKey) => AVAILABLE_MODULES[k],
    can: (c: Capability) => caps === '*' || !!caps?.includes(c),
    location: null,
    locationId: 'creekside',
    availableLocations: [],
    canAllLocations: false,
    setLocation: vi.fn(),
    logout: vi.fn(),
    switchUser: vi.fn(),
  };
}

import { SidebarContent } from './Sidebar';

const wrap = (ui: React.ReactElement) =>
  render(
    <MemoryRouter>
      <BrandProvider>{ui}</BrandProvider>
    </MemoryRouter>,
  );

describe('Sidebar — two-level grouped IA (workspace admin)', () => {
  beforeEach(() => {
    mockSession = sessionFor('workspace_admin');
  });

  it('renders the six primary domains and the Admin group (expanded)', () => {
    wrap(<SidebarContent variant="expanded" />);
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    for (const label of ['Work', 'Operations', 'Growth & marketing', 'Analytics', 'Services']) {
      expect(within(nav).getByText(label)).toBeInTheDocument();
    }
    // Admin surfaced with Settings + Usage & billing.
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Usage & billing' })).toBeInTheDocument();
  });

  it('exposes the Sixth global launcher (not a nav tab)', () => {
    wrap(<SidebarContent variant="expanded" />);
    expect(screen.getByRole('button', { name: /ask sixth/i })).toBeInTheDocument();
    // Intelligence is never a navigable route.
    expect(screen.queryByRole('link', { name: /sixth/i })).not.toBeInTheDocument();
  });

  it('keeps entitled-but-unavailable modules locked (not a link), never dimmed', () => {
    wrap(<SidebarContent variant="expanded" />);
    // Admin is entitled to Inbox/Insurance but they are unavailable → locked.
    expect(screen.queryByRole('link', { name: 'Insurance & payments' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Inbox' })).not.toBeInTheDocument();
    expect(screen.getByText('Insurance & payments')).toBeInTheDocument();
    expect(screen.getByText('Inbox')).toBeInTheDocument();
  });

  it('collapsed rail: icon-only items carry accessible names for tooltips', () => {
    wrap(<SidebarContent variant="rail" collapsible onToggleCollapse={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Patients' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tasks & activity' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ask sixth/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  });

  it('consolidates workspace identity + location into the sidebar header', () => {
    wrap(<SidebarContent variant="expanded" />);
    expect(
      screen.getByRole('button', { name: /switch workspace location or skin/i }),
    ).toBeInTheDocument();
  });
});

describe('Sidebar — role-scoped IA hides denied destinations (front office)', () => {
  beforeEach(() => {
    mockSession = sessionFor('front_office');
  });

  it('hides role-denied destinations entirely (not dimmed)', () => {
    wrap(<SidebarContent variant="expanded" />);
    // Not entitled → absent from the DOM (not a disabled/locked row either).
    expect(screen.queryByText('Growth')).not.toBeInTheDocument();
    expect(screen.queryByText('Performance')).not.toBeInTheDocument();
    expect(screen.queryByText('Inbox')).not.toBeInTheDocument();
    expect(screen.queryByText('Insurance & payments')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
  });

  it('hides a primary domain that has no accessible destinations', () => {
    wrap(<SidebarContent variant="expanded" />);
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    // Analytics (Performance only) collapses away; Admin footer disappears.
    expect(within(nav).queryByText('Analytics')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    // Domains that still have at least one accessible item remain.
    expect(within(nav).getByText('Operations')).toBeInTheDocument();
    expect(within(nav).getByText('Services')).toBeInTheDocument();
  });

  it('keeps Service requests visible for front office', () => {
    wrap(<SidebarContent variant="expanded" />);
    expect(screen.getByRole('link', { name: 'Service requests' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Support' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Schedule' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Smile Studio' })).toBeInTheDocument();
  });
});
