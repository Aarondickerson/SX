import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrandProvider } from '@/lib/brand';

const contact = {
  id: 'c1',
  locationId: 'loc1',
  type: 'patient',
  firstName: 'Jordan',
  lastName: 'Rivera',
  phone: '555-0100',
  email: 'jordan@example.com',
  source: 'web_form',
  sourceProvenance: 'reported',
  consent: 'opted_in',
  outcome: null,
  stage: 'new',
  confidence: 0.5,
  createdAt: '2026-01-01T00:00:00Z',
  lastActivityAt: '2026-01-01T00:00:00Z',
  statusNote: 'Overdue on recall',
};

vi.mock('@/lib/useStore', () => ({ useDb: () => ({ contacts: [contact] }) }));
vi.mock('@/lib/session', () => ({ useSession: () => ({ user: { id: 'u1' }, canAccess: () => true }) }));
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
  useContactsData: () => ({
    contacts: [contact],
    isLoading: false,
    isError: false,
    isPermissionDenied: false,
    error: null,
    source: 'local',
    refetch: vi.fn(),
  }),
}));

import { RecordPanel } from './RecordPanel';

const wrap = () =>
  render(
    <BrandProvider>
      <RecordPanel contactId="c1" />
    </BrandProvider>,
  );

describe('RecordPanel — Sixth surface composition (U14)', () => {
  it('renders the inline Sixth insight', () => {
    wrap();
    expect(screen.getByText('Sixth')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Call to reschedule recall' })).toBeInTheDocument();
  });

  it('toggles the contextual docked Sixth panel', async () => {
    wrap();
    expect(screen.queryByRole('complementary', { name: 'Sixth' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /ask sixth/i }));
    expect(screen.getByRole('complementary', { name: 'Sixth' })).toBeInTheDocument();
    expect(screen.getByText('Jordan Rivera · Patient')).toBeInTheDocument();
  });

  it('drafts a note with Sixth and Insert fills the note field without sending', async () => {
    wrap();
    await userEvent.click(screen.getByRole('tab', { name: 'Activity' }));
    const note = screen.getByLabelText('Add a note') as HTMLTextAreaElement;
    expect(note.value).toBe('');

    await userEvent.click(screen.getByRole('button', { name: /draft with sixth/i }));
    // The editable draft appears, then Insert hands it to the note field.
    await screen.findByLabelText(/Draft with Sixth — note for Jordan Rivera/i);
    await userEvent.click(screen.getByRole('button', { name: 'Insert' }));

    expect(note.value.length).toBeGreaterThan(0);
    expect(note.value).toMatch(/Jordan Rivera/);
    // Still unsaved — Insert never auto-sends; the composer closed.
    expect(screen.queryByRole('button', { name: 'Insert' })).not.toBeInTheDocument();
  });
});
