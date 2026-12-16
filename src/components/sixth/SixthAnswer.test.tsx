import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SixthAnswer } from './SixthAnswer';
import { BrandProvider } from '@/lib/brand';
import type { SourcesRequest } from '@/lib/sixth/sources';

// Control authorization directly; SixthAnswer's sources seam reads canAccess.
const canAccess = vi.fn(() => true);
vi.mock('@/lib/session', () => ({
  useSession: () => ({ canAccess }),
}));

function renderAnswer(ui: React.ReactElement) {
  return render(<BrandProvider>{ui}</BrandProvider>);
}

const sources: SourcesRequest = {
  module: 'patients',
  candidates: [
    { id: 's1', label: 'Unconfirmed visit — Jordan Rivera', kind: 'appointment', freshness: 'synced 5m ago' },
  ],
};

beforeEach(() => {
  canAccess.mockReset();
  canAccess.mockReturnValue(true);
});

describe('SixthAnswer — response-first (U14)', () => {
  it('shows the answer + actions but no citation chips / metadata by default', () => {
    renderAnswer(
      <SixthAnswer
        actions={[{ label: 'Draft reminders', primary: true }, { label: 'Open list' }]}
        sources={sources}
      >
        Three consultations are unconfirmed today.
      </SixthAnswer>,
    );
    expect(screen.getByText('Three consultations are unconfirmed today.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Draft reminders' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open list' })).toBeInTheDocument();
    // No provenance leaked into the default view.
    expect(screen.queryByText(/synced 5m ago/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Jordan Rivera/)).not.toBeInTheDocument();
    expect(screen.queryByText(/confidence/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/as of/i)).not.toBeInTheDocument();
    // The quiet, collapsed View sources control is present.
    const toggle = screen.getByRole('button', { name: /view sources/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('reveals evidence on demand for an authorized viewer', async () => {
    renderAnswer(<SixthAnswer sources={sources}>Answer.</SixthAnswer>);
    await userEvent.click(screen.getByRole('button', { name: /view sources/i }));
    expect(await screen.findByText(/Jordan Rivera/)).toBeInTheDocument();
    expect(screen.getByText(/synced 5m ago/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /hide sources/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('enforces authorization on open — denied without disclosing records', async () => {
    canAccess.mockReturnValue(false);
    renderAnswer(<SixthAnswer sources={sources}>Answer.</SixthAnswer>);
    await userEvent.click(screen.getByRole('button', { name: /view sources/i }));
    expect(await screen.findByText(/don’t have access to the sources/i)).toBeInTheDocument();
    expect(screen.queryByText(/Jordan Rivera/)).not.toBeInTheDocument();
    expect(canAccess).toHaveBeenCalledWith('patients');
  });

  it('keeps a meaningful limitation inline in the answer', () => {
    renderAnswer(
      <SixthAnswer limitation="Eaglesoft sync is unavailable; counts may be stale.">
        Here is the summary.
      </SixthAnswer>,
    );
    expect(
      screen.getByText('Eaglesoft sync is unavailable; counts may be stale.'),
    ).toBeInTheDocument();
  });

  it('announces streaming accessibly and does not mark it complete', () => {
    renderAnswer(<SixthAnswer status="streaming">Partial answer…</SixthAnswer>);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Generating…')).toBeInTheDocument();
  });

  it('shows the thinking state with an accessible status', () => {
    renderAnswer(<SixthAnswer status="loading" />);
    expect(screen.getByText('Sixth is thinking')).toBeInTheDocument();
  });

  it('error (no change) reassures nothing changed and offers a non-destructive retry', async () => {
    const onRetry = vi.fn();
    renderAnswer(<SixthAnswer status="error" onRetry={onRetry} />);
    expect(screen.getByText(/Nothing was changed/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('error (unconfirmed write) must reconcile before the retry is enabled', () => {
    const { rerender } = renderAnswer(
      <SixthAnswer status="error-unconfirmed" onRetry={vi.fn()} reconciled={false} />,
    );
    expect(screen.getByText(/checking before you retry/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /checking/i })).toBeDisabled();

    rerender(
      <BrandProvider>
        <SixthAnswer status="error-unconfirmed" onRetry={vi.fn()} reconciled />
      </BrandProvider>,
    );
    expect(screen.getByRole('button', { name: /try again/i })).toBeEnabled();
  });

  it('permission-denied explains without disclosing protected data', () => {
    renderAnswer(<SixthAnswer status="permission-denied" />);
    expect(screen.getByText(/can’t answer this with your current access/i)).toBeInTheDocument();
  });

  it('unavailable routes to a workspace admin', () => {
    const onAdmin = vi.fn();
    renderAnswer(<SixthAnswer status="unavailable" onAdmin={onAdmin} />);
    expect(screen.getByText(/isn’t enabled for this workspace yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /contact a workspace admin/i })).toBeInTheDocument();
  });

  it('empty/resting offers suggested prompts', async () => {
    const onPrompt = vi.fn();
    renderAnswer(
      <SixthAnswer status="empty" prompts={['What needs attention?']} onPrompt={onPrompt} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'What needs attention?' }));
    expect(onPrompt).toHaveBeenCalledWith('What needs attention?');
  });
});
