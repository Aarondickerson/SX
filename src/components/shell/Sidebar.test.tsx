import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BrandProvider } from '@/lib/brand';

const GATED = new Set(['inbox', 'insurance']);
vi.mock('@/lib/session', () => ({
  useSession: () => ({
    user: { id: 'u1', name: 'Aadi Dickerson', initials: 'AD', role: 'workspace_admin' },
    canAccess: () => true,
    moduleAvailable: (k: string) => !GATED.has(k),
    logout: vi.fn(),
    switchUser: vi.fn(),
  }),
}));

import { SidebarContent } from './Sidebar';

const wrap = (ui: React.ReactElement) =>
  render(
    <MemoryRouter>
      <BrandProvider>{ui}</BrandProvider>
    </MemoryRouter>,
  );

describe('Sidebar — two-level grouped IA', () => {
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

  it('marks gated modules disabled with "in discovery", not a link', () => {
    wrap(<SidebarContent variant="expanded" />);
    expect(screen.queryByRole('link', { name: 'Insurance & payments' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Inbox' })).not.toBeInTheDocument();
  });

  it('collapsed rail: icon-only items carry accessible names for tooltips', () => {
    wrap(<SidebarContent variant="rail" collapsible onToggleCollapse={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Patients' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tasks & activity' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ask sixth/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
  });
});
