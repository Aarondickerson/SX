import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Contact } from '@/lib/types';

vi.mock('@/lib/session', () => ({ useSession: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/lib/data', () => ({
  useMoveStage: () => ({ move: vi.fn().mockResolvedValue(undefined), isPending: false, error: null }),
}));

import { PipelineBoard } from './PipelineBoard';

const base: Omit<Contact, 'id' | 'firstName' | 'lastName' | 'stage'> = {
  locationId: 'loc1',
  type: 'inquiry',
  phone: '555-0100',
  email: 'x@example.com',
  source: 'web_form',
  sourceProvenance: 'reported',
  consent: 'unknown',
  outcome: null,
  confidence: 0.6,
  createdAt: '2026-01-01T00:00:00Z',
  lastActivityAt: '2026-01-01T00:00:00Z',
};

const contacts: Contact[] = [
  { ...base, id: 'c1', firstName: 'Ada', lastName: 'Lovelace', stage: 'new' },
  { ...base, id: 'c2', firstName: 'Grace', lastName: 'Hopper', stage: 'contacted' },
];

describe('PipelineBoard — reusable group-by-stage board (U02)', () => {
  it('renders every stage as a column and places records by stage', () => {
    render(<PipelineBoard contacts={contacts} onOpenRecord={() => {}} refetch={() => {}} />);
    expect(screen.getByText('New inquiry')).toBeInTheDocument();
    expect(screen.getByText('Contacted')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
  });

  it('exposes keyboard-accessible drag instructions (not drag-only)', () => {
    render(<PipelineBoard contacts={contacts} onOpenRecord={() => {}} refetch={() => {}} />);
    // @dnd-kit renders the screenReaderInstructions into a hidden live element.
    expect(
      screen.getByText(/press Space or Enter to pick it up, use the arrow keys/i),
    ).toBeInTheDocument();
  });
});
