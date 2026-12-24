import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrandProvider } from '@/lib/brand';
import { IdentificationPanel } from './IdentificationPanel';
import type { PossibleMatch } from '@/lib/identify';
import type { Contact } from '@/lib/types';

const jordan: Contact = {
  id: 'c1',
  locationId: 'loc1',
  type: 'patient',
  firstName: 'Jordan',
  lastName: 'Rivera',
  phone: '(555) 010-0100',
  email: 'jordan@example.com',
  source: 'web_form',
  sourceProvenance: 'reported',
  consent: 'opted_in',
  stage: 'new',
  outcome: null,
  confidence: 0.5,
  createdAt: '2026-01-01T00:00:00Z',
  lastActivityAt: '2026-01-01T00:00:00Z',
};
const match: PossibleMatch = {
  contact: jordan,
  score: 0.93,
  reasons: [
    { label: 'Name exact', kind: 'match' },
    { label: 'Phone exact', kind: 'match' },
  ],
};

const renderPanel = (props: Partial<Parameters<typeof IdentificationPanel>[0]> = {}) =>
  render(
    <BrandProvider>
      <IdentificationPanel
        status="ready"
        matches={[match]}
        reviewed={new Set()}
        onToggleReviewed={() => {}}
        {...props}
      />
    </BrandProvider>,
  );

describe('IdentificationPanel', () => {
  it('lists a match as advisory with its confidence and reasons, and offers no link or merge', () => {
    renderPanel();
    const item = screen.getByRole('listitem', { name: 'Possible match: Jordan Rivera' });
    expect(item).toHaveTextContent('93% · Likely same person');
    expect(item).toHaveTextContent('Name exact');
    expect(item).toHaveTextContent('Phone exact');
    expect(screen.getByText(/Advisory only — nothing is linked or merged/)).toBeInTheDocument();
    expect(screen.getByText(/Full record merge is a separate, authorized flow/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /link|merge/i })).toBeNull();
  });

  it('"Not this person" only reports the review; it is toggleable', async () => {
    const onToggleReviewed = vi.fn();
    const { rerender } = renderPanel({ onToggleReviewed });
    await userEvent.click(screen.getByRole('button', { name: 'Not this person' }));
    expect(onToggleReviewed).toHaveBeenCalledWith('c1');
    rerender(
      <BrandProvider>
        <IdentificationPanel status="ready" matches={[match]} reviewed={new Set(['c1'])} onToggleReviewed={onToggleReviewed} />
      </BrandProvider>,
    );
    expect(screen.getByRole('button', { name: 'Marked not this person' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a read-in-progress state, never "no matches", while checking', () => {
    renderPanel({ status: 'loading', matches: [] });
    expect(screen.getByRole('status')).toHaveTextContent('Checking authorized records…');
    expect(screen.queryByText(/looks like a new person/)).toBeNull();
  });

  it('says it is a new person when nothing matches', () => {
    renderPanel({ matches: [] });
    expect(screen.getByText(/This looks like a new person/)).toBeInTheDocument();
  });

  it('renders nothing before there is enough input', () => {
    const { container } = renderPanel({ status: 'idle', matches: [] });
    expect(container).toBeEmptyDOMElement();
  });
});
