import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SixthInsight } from './SixthInsight';
import { BrandProvider } from '@/lib/brand';

const wrap = (ui: React.ReactElement) => render(<BrandProvider>{ui}</BrandProvider>);

describe('SixthInsight (inline insight)', () => {
  it('shows the Sixth label, a concise insight, and one optional action', async () => {
    const onClick = vi.fn();
    wrap(
      <SixthInsight action={{ label: 'Call to reschedule recall', onClick }}>
        Overdue on recall.
      </SixthInsight>,
    );
    expect(screen.getByText('Sixth')).toBeInTheDocument();
    expect(screen.getByText('Overdue on recall.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Call to reschedule recall' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders an accessible loading state', () => {
    wrap(<SixthInsight status="loading" />);
    expect(screen.getByText('Sixth is thinking')).toBeInTheDocument();
  });

  it('renders a not-enabled state', () => {
    wrap(<SixthInsight status="not-enabled" />);
    expect(screen.getByText(/isn’t enabled here/i)).toBeInTheDocument();
  });
});
