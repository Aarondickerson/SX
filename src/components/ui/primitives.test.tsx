import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Badge,
  Button,
  ConfidenceBar,
  Field,
  IconButton,
  Input,
  StatusDot,
  Textarea,
  Toggle,
  Segmented,
} from './primitives';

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
    expect(btn.className).toContain('bg-accent-solid');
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

describe('D04-4 state matrix', () => {
  describe('Button', () => {
    it('loading shows "Saving…", is busy, keeps its fill, and ignores clicks', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(
        <>
          <Button>Idle</Button>
          <Button loading onClick={onClick}>
            Create inquiry
          </Button>
        </>,
      );
      const idle = screen.getByRole('button', { name: 'Idle' });
      const btn = screen.getByRole('button', { name: 'Saving…' });
      expect(btn).toHaveAttribute('aria-busy', 'true');
      expect(btn).toHaveAttribute('aria-disabled', 'true');
      expect(btn).not.toBeDisabled();
      expect(btn).not.toHaveTextContent('Create inquiry');
      expect(btn.className.replace(' cursor-progress', '')).toBe(idle.className);
      await user.click(btn);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('loading keeps keyboard focus so a pending write never drops it', () => {
      const { rerender } = render(<Button>Save</Button>);
      const btn = screen.getByRole('button');
      btn.focus();
      rerender(<Button loading>Save</Button>);
      expect(btn).toHaveFocus();
    });

    it('accepts a custom loading label', () => {
      render(
        <Button loading loadingLabel="Adding…">
          Add task
        </Button>,
      );
      expect(screen.getByRole('button', { name: 'Adding…' })).toBeInTheDocument();
    });

    it('fires onClick again once loading ends', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      const { rerender } = render(
        <Button loading onClick={onClick}>
          Save
        </Button>,
      );
      rerender(<Button onClick={onClick}>Save</Button>);
      const btn = screen.getByRole('button', { name: 'Save' });
      expect(btn).not.toHaveAttribute('aria-busy');
      await user.click(btn);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it.each(['primary', 'secondary', 'danger', 'subtle'] as const)(
      'disabled %s uses the --elev fill and --muted label instead of fading',
      (variant) => {
        render(
          <Button variant={variant} disabled>
            Call
          </Button>,
        );
        const btn = screen.getByRole('button', { name: 'Call' });
        expect(btn).toBeDisabled();
        expect(btn.className).toContain('disabled:bg-elev');
        expect(btn.className).toContain('disabled:text-ink-ter');
        expect(btn.className).not.toContain('disabled:opacity-40');
      },
    );

    it('disabled ghost keeps a transparent fill with the --muted label', () => {
      render(
        <Button variant="ghost" disabled>
          Discard
        </Button>,
      );
      const btn = screen.getByRole('button', { name: 'Discard' });
      expect(btn.className).toContain('disabled:bg-transparent');
      expect(btn.className).toContain('disabled:text-ink-ter');
    });
  });

  it('disabled IconButton uses the --elev fill and --muted glyph', () => {
    render(
      <IconButton label="Close" disabled>
        x
      </IconButton>,
    );
    const btn = screen.getByRole('button', { name: 'Close' });
    expect(btn).toBeDisabled();
    expect(btn.className).toContain('disabled:bg-elev');
    expect(btn.className).toContain('disabled:text-ink-ter');
  });

  describe.each([
    ['Input', (p: { invalid?: boolean; disabled?: boolean }) => <Input aria-label="Field" {...p} />],
    ['Textarea', (p: { invalid?: boolean; disabled?: boolean }) => <Textarea aria-label="Field" {...p} />],
  ])('%s', (_, El) => {
    it('default uses a 1 px --line border and a --accent focus border', () => {
      render(El({}));
      const el = screen.getByRole('textbox', { name: 'Field' });
      expect(el.className).toMatch(/(^|\s)border(\s|$)/);
      expect(el.className).toContain('border-line');
      expect(el.className).toContain('focus:border-accent');
      expect(el).not.toHaveAttribute('aria-invalid');
    });

    it('error uses a 2 px --bad border that stays red on focus, plus aria-invalid', () => {
      render(El({ invalid: true }));
      const el = screen.getByRole('textbox', { name: 'Field' });
      expect(el).toHaveAttribute('aria-invalid', 'true');
      expect(el.className).toContain('border-2');
      expect(el.className).toContain('border-bad');
      expect(el.className).toContain('focus:border-bad');
      expect(el.className).not.toContain('focus:border-accent');
    });

    it('disabled uses the --elev fill and --muted text', () => {
      render(El({ disabled: true }));
      const el = screen.getByRole('textbox', { name: 'Field' });
      expect(el).toBeDisabled();
      expect(el.className).toContain('disabled:bg-elev');
      expect(el.className).toContain('disabled:text-ink-ter');
    });
  });

  it('Field shows the error helper in --bad-text in place of the hint', () => {
    render(
      <Field label="Phone" hint="Mobile preferred" error="Enter a 10-digit phone">
        <Input aria-label="Phone" invalid />
      </Field>,
    );
    const helper = screen.getByText('Enter a 10-digit phone');
    expect(helper.className).toContain('text-bad-text');
    expect(screen.queryByText('Mobile preferred')).not.toBeInTheDocument();
  });

  it.each([
    ['accent', 'text-accent'],
    ['green', 'text-good-text'],
    ['amber', 'text-warn-text'],
    ['red', 'text-bad-text'],
    ['neutral', 'text-ink-sec'],
  ] as const)('Badge %s pairs a dot with AA-safe, semibold text', (tone, textClass) => {
    render(
      <Badge tone={tone} dot>
        Label
      </Badge>,
    );
    const badge = screen.getByText('Label');
    expect(badge.className).toContain(textClass);
    expect(badge.className).toContain('font-semibold');
    expect(badge.querySelector('[aria-hidden="true"]')).not.toBeNull();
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
