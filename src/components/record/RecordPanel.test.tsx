import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrandProvider } from '@/lib/brand';

const contact = {
  id: 'c1',
  locationId: 'creekside',
  type: 'patient',
  firstName: 'Jordan',
  lastName: 'Rivera',
  phone: '(281) 555-0140',
  email: 'jordan.r@example.com',
  insurance: 'Delta',
  source: 'web_form',
  sourceProvenance: 'verified',
  consent: 'opted_in',
  outcome: null,
  stage: 'new',
  confidence: 0.5,
  createdAt: '2026-01-01T00:00:00Z',
  lastActivityAt: '2026-01-01T00:00:00Z',
};

const contactsState = {
  contacts: [contact] as (typeof contact)[],
  isLoading: false,
  isError: false,
  isPermissionDenied: false,
  error: null as Error | null,
  source: 'local' as const,
  refetch: vi.fn(),
};

vi.mock('@/lib/useStore', () => ({ useDb: () => ({ contacts: [] }) }));
vi.mock('@/lib/session', () => ({
  useSession: () => ({ user: { id: 'u1', role: 'front_desk' }, canAccess: () => true }),
}));
vi.mock('@/lib/selectors', () => ({
  tasksForContact: () => [],
  notesForContact: () => [],
  activityForContact: () => [],
  appointmentsForContact: () => [],
}));
vi.mock('@/lib/data', () => ({
  useAddNote: () => ({ add: vi.fn(), isPending: false, error: null }),
  useCreateTask: () => ({ create: vi.fn(), isPending: false, error: null }),
  useSetTaskStatus: () => ({ setStatus: vi.fn() }),
  useContactsData: () => contactsState,
}));

import { RecordPanel } from './RecordPanel';

const wrap = (props: Partial<Parameters<typeof RecordPanel>[0]> = {}) =>
  render(
    <BrandProvider>
      <RecordPanel contactId="c1" {...props} />
    </BrandProvider>,
  );

beforeEach(() => {
  Object.assign(contactsState, {
    contacts: [contact],
    isLoading: false,
    isError: false,
    isPermissionDenied: false,
    error: null,
  });
  contactsState.refetch.mockClear();
});

describe('RecordPanel — D04-3 record header, tabs and states (SIXTH-643)', () => {
  it('renders the header tags and the Phone / Email / Location contact grid', () => {
    wrap();
    const summary = screen.getByRole('region', { name: 'Record summary' });
    expect(within(summary).getByRole('heading', { name: 'Jordan Rivera' })).toBeInTheDocument();
    const tags = within(summary).getByRole('list', { name: 'Tags' });
    expect(within(tags).getByText('Insurance: Delta')).toBeInTheDocument();
    expect(within(summary).getByText('Phone').nextSibling).toHaveTextContent('(281) 555-0140');
    expect(within(summary).getByText('Email').nextSibling).toHaveTextContent('jordan.r@example.com');
    expect(within(summary).getByText('Location').nextSibling).toHaveTextContent('Creekside');
  });

  it('renders the association slot inside the header', () => {
    wrap({ association: <div>Linked to inquiry</div> });
    const summary = screen.getByRole('region', { name: 'Record summary' });
    expect(within(summary).getByText('Linked to inquiry')).toBeInTheDocument();
  });

  it('exposes the sections as a tablist with arrow-key movement', async () => {
    wrap();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Overview', 'Visits', 'Follow-ups', 'Activity']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tabs[0].id);

    tabs[0].focus();
    await userEvent.keyboard('{ArrowRight}');
    const visits = screen.getByRole('tab', { name: 'Visits' });
    expect(visits).toHaveAttribute('aria-selected', 'true');
    expect(visits).toHaveFocus();
    expect(screen.getByText('No appointments on file.')).toBeInTheDocument();

    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows the loading skeleton while the record loads', () => {
    contactsState.isLoading = true;
    contactsState.contacts = [];
    wrap();
    expect(screen.getByRole('status', { name: 'Loading record' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('shows a retryable error when the record fails to load', async () => {
    contactsState.isError = true;
    contactsState.contacts = [];
    wrap();
    expect(screen.getByText('Couldn’t load this record')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(contactsState.refetch).toHaveBeenCalled();
  });

  it('shows not found for a record outside the authorized list', () => {
    contactsState.contacts = [];
    wrap();
    expect(screen.getByText('Record not found')).toBeInTheDocument();
  });

  it('shows permission denied when the server refuses the read', () => {
    contactsState.isPermissionDenied = true;
    wrap();
    expect(screen.getByText('You don’t have access')).toBeInTheDocument();
  });
});
