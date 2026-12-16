import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SixthDocked } from './SixthDocked';
import { BrandProvider } from '@/lib/brand';

const wrap = (ui: React.ReactElement) => render(<BrandProvider>{ui}</BrandProvider>);

describe('SixthDocked (contextual launcher)', () => {
  it('is a labelled complementary region with the record context', () => {
    wrap(<SixthDocked recordContext="Jordan Rivera · Patient" />);
    const region = screen.getByRole('complementary', { name: 'Sixth' });
    expect(region).toBeInTheDocument();
    expect(screen.getByText('Jordan Rivera · Patient')).toBeInTheDocument();
  });

  it('offers suggested prompts', async () => {
    const onPrompt = vi.fn();
    wrap(
      <SixthDocked
        recordContext="ctx"
        prompts={['What’s the next best action?']}
        onPrompt={onPrompt}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'What’s the next best action?' }));
    expect(onPrompt).toHaveBeenCalledWith('What’s the next best action?');
  });

  it('has a named ask input and send control; sending clears the input', async () => {
    const onAsk = vi.fn();
    wrap(<SixthDocked recordContext="ctx" onAsk={onAsk} />);
    const input = screen.getByLabelText('Ask Sixth');
    await userEvent.type(input, 'When is the next opening?');
    await userEvent.click(screen.getByRole('button', { name: 'Ask Sixth' }));
    expect(onAsk).toHaveBeenCalledWith('When is the next opening?');
    expect(input).toHaveValue('');
  });

  it('can be closed', async () => {
    const onClose = vi.fn();
    wrap(<SixthDocked recordContext="ctx" onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close Sixth' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
