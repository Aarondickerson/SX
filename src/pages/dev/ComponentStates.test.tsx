import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import ComponentStates from './ComponentStates';

describe('/dev/states', () => {
  it('shows the accent badge alongside the severity badges', () => {
    render(<ComponentStates />);
    const accent = screen.getByText('New');
    expect(accent.className).toContain('bg-accent-subtle');
    expect(accent.className).toContain('text-accent');
    expect(screen.getByText('Accent')).toBeInTheDocument();
    for (const label of ['Confirmed', 'Due today', 'Overdue', 'Draft']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});
