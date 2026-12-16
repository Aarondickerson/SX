import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WriteStatus } from './WriteStatus';
import { IDLE, writeReducer, type WriteState } from '@/lib/writeState';

const submitting = (): WriteState =>
  writeReducer(writeReducer(IDLE, { type: 'submit' }), { type: 'valid' });

describe('WriteStatus', () => {
  it('is a polite live region present even when idle (so changes announce)', () => {
    render(<WriteStatus state={IDLE} />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region.className).toContain('sr-only');
  });

  it('announces the pending message and sets aria-busy while submitting', () => {
    render(<WriteStatus state={submitting()} />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveTextContent('Saving…');
  });

  it('shows an icon AND a text label (never color-only) on failure', () => {
    render(<WriteStatus state={writeReducer(submitting(), { type: 'fail' })} />);
    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('nothing was created');
    expect(region.querySelector('svg')).not.toBeNull();
  });

  it('renders an operation-specific success message with aria-busy false', () => {
    render(
      <WriteStatus
        state={writeReducer(submitting(), { type: 'succeed', message: 'Note added' })}
      />,
    );
    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Note added');
    expect(region).toHaveAttribute('aria-busy', 'false');
  });
});
