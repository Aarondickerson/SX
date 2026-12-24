import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, ConfidenceBar, IconButton, Input, StatusDot, Textarea, Toggle, Segmented } from './primitives';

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

describe('focus ring (2 px on every focusable primitive)', () => {
  it.each([
    ['Button', () => render(<Button>Save</Button>), () => screen.getByRole('button')],
    ['IconButton', () => render(<IconButton label="Close">x</IconButton>), () => screen.getByRole('button')],
    ['Input', () => render(<Input aria-label="Name" />), () => screen.getByRole('textbox')],
    ['Textarea', () => render(<Textarea aria-label="Note" />), () => screen.getByRole('textbox')],
  ])('%s keeps a 2 px focus-visible ring', (_, mount, get) => {
    mount();
    const el = get();
    expect(el.className).toContain('focus-visible:ring-2');
    expect(el.className).not.toMatch(/(^|\s)focus:outline-none/);
  });
});

describe('colour is never the only signal', () => {
  it('marks an invalid Input for assistive tech, not just with a red border', () => {
    render(<Input aria-label="Email" invalid />);
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('hides the decorative StatusDot from assistive tech', () => {
    const { container } = render(<StatusDot tone="red" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('exposes ConfidenceBar as a meter with a text value', () => {
    render(<ConfidenceBar value={0.42} />);
    const meter = screen.getByRole('meter', { name: 'Confidence' });
    expect(meter).toHaveAttribute('aria-valuenow', '42');
    expect(meter).toHaveAttribute('aria-valuetext', '42%');
  });
});
