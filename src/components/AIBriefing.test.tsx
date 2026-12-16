import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AIBriefing } from './AIBriefing';
import { BrandProvider } from '@/lib/brand';

function renderBriefing(ui: React.ReactElement) {
  return render(<BrandProvider>{ui}</BrandProvider>);
}

describe('AIBriefing (Sixth, U14)', () => {
  it('labels the card with the canonical Sixth name, not the legacy name', () => {
    renderBriefing(<AIBriefing>Three consultations are unconfirmed today.</AIBriefing>);
    expect(screen.getByText('Sixth')).toBeInTheDocument();
    expect(screen.queryByText('SX Intelligence')).not.toBeInTheDocument();
  });

  it('retains accessible AI attribution but drops the repeated visual "AI" badge', () => {
    renderBriefing(<AIBriefing>Answer body.</AIBriefing>);
    // Accessible attribution (sr-only) is present...
    expect(screen.getByText('AI assistant')).toBeInTheDocument();
    // ...but the old exact "AI" badge is gone.
    expect(screen.queryByText('AI', { exact: true })).not.toBeInTheDocument();
  });

  it('renders on the neutral --ai-* surface tokens (no hardcoded plum classes)', () => {
    const { container } = renderBriefing(<AIBriefing>Answer body.</AIBriefing>);
    const card = container.firstElementChild as HTMLElement;
    expect(card.className).toContain('bg-ai-surface');
    expect(card.className).toContain('border-ai-border');
    expect(card.className).not.toContain('bg-plum-dim');
  });

  it('renders the answer body and an optional action that fires onClick', async () => {
    const onClick = vi.fn();
    renderBriefing(
      <AIBriefing action={{ label: 'Open list', onClick }}>The answer.</AIBriefing>,
    );
    expect(screen.getByText('The answer.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open list' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('keeps provenance hidden by default (response-first) and shows it only when opened', () => {
    const { rerender } = renderBriefing(
      <AIBriefing provenance={<span>Source: appointments</span>}>Answer.</AIBriefing>,
    );
    expect(screen.queryByText('Source: appointments')).not.toBeInTheDocument();

    rerender(
      <BrandProvider>
        <AIBriefing provenance={<span>Source: appointments</span>} sourcesOpen>
          Answer.
        </AIBriefing>
      </BrandProvider>,
    );
    expect(screen.getByText('Source: appointments')).toBeInTheDocument();
  });
});
