import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, Toggle, Segmented } from './primitives';

describe('Button', () => {
  it('renders a native button and fires onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    const btn = screen.getByRole('button', { name: 'Save' });
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies token-based variant classes (no hardcoded color)', () => {
    render(<Button variant="primary">Save</Button>);
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn.className).toContain('bg-plum');
    expect(btn.className).not.toMatch(/#[0-9a-fA-F]{3,6}/);
  });
});

describe('Toggle (React Aria Switch)', () => {
  it('exposes a switch role reflecting its state', () => {
    render(<Toggle checked onChange={() => {}} label="Notifications" />);
    const sw = screen.getByRole('switch', { name: 'Notifications' });
    expect(sw).toBeChecked();
  });

  it('fires onChange on click and keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Toggle checked={false} onChange={onChange} label="Notifications" />);
    const sw = screen.getByRole('switch', { name: 'Notifications' });
    await user.click(sw);
    expect(onChange).toHaveBeenLastCalledWith(true);
    sw.focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('Segmented (React Aria RadioGroup)', () => {
  function Harness() {
    const [value, setValue] = useState<'all' | 'patient'>('all');
    return (
      <Segmented
        label="Filter"
        value={value}
        onChange={setValue}
        options={[
          { value: 'all', label: 'All' },
          { value: 'patient', label: 'Patients' },
        ]}
      />
    );
  }

  it('exposes a radiogroup with selectable options', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const group = screen.getByRole('radiogroup', { name: 'Filter' });
    expect(group).toBeInTheDocument();
    const all = screen.getByRole('radio', { name: 'All' });
    const patients = screen.getByRole('radio', { name: 'Patients' });
    expect(all).toBeChecked();
    await user.click(patients);
    expect(patients).toBeChecked();
    expect(all).not.toBeChecked();
  });
});
