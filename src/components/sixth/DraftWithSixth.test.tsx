import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DraftWithSixth } from './DraftWithSixth';
import { BrandProvider } from '@/lib/brand';

const wrap = (ui: React.ReactElement) => render(<BrandProvider>{ui}</BrandProvider>);

describe('DraftWithSixth composer', () => {
  it('generates an editable, attributed draft on open', async () => {
    const generate = vi.fn(() => 'Called the patient about recall.');
    wrap(<DraftWithSixth generate={generate} onInsert={vi.fn()} onDiscard={vi.fn()} />);

    expect(screen.getByText('Draft with Sixth')).toBeInTheDocument();
    // Accessible attribution / review cue.
    expect(screen.getByText(/AI-generated draft — review before use/i)).toBeInTheDocument();
    const textarea = await screen.findByDisplayValue('Called the patient about recall.');
    expect(textarea.tagName).toBe('TEXTAREA');
  });

  it('inserts the (edited) draft without auto-sending or saving', async () => {
    const generate = vi.fn(() => 'Original draft.');
    const onInsert = vi.fn();
    const onDiscard = vi.fn();
    wrap(<DraftWithSixth generate={generate} onInsert={onInsert} onDiscard={onDiscard} />);

    const textarea = await screen.findByDisplayValue('Original draft.');
    await userEvent.clear(textarea);
    await userEvent.type(textarea, 'Edited by the user.');
    await userEvent.click(screen.getByRole('button', { name: 'Insert' }));

    expect(onInsert).toHaveBeenCalledWith('Edited by the user.');
    // Insert is the only path — nothing was discarded/sent on its own.
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it('regenerates a fresh draft on demand', async () => {
    let n = 0;
    const generate = vi.fn(() => `Draft ${(n += 1)}`);
    wrap(<DraftWithSixth generate={generate} onInsert={vi.fn()} onDiscard={vi.fn()} />);

    await screen.findByDisplayValue('Draft 1');
    await userEvent.click(screen.getByRole('button', { name: 'Regenerate' }));
    await waitFor(() => expect(screen.getByDisplayValue('Draft 2')).toBeInTheDocument());
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('discards without inserting', async () => {
    const onInsert = vi.fn();
    const onDiscard = vi.fn();
    wrap(
      <DraftWithSixth generate={() => 'Draft.'} onInsert={onInsert} onDiscard={onDiscard} />,
    );
    await screen.findByDisplayValue('Draft.');
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }));
    expect(onDiscard).toHaveBeenCalledOnce();
    expect(onInsert).not.toHaveBeenCalled();
  });
});
