import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal, Drawer } from './overlay';

/**
 * Accessible-interactions spec (design-system): dialogs trap focus, close on
 * Escape, and return focus to the trigger. These are provided by React Aria.
 */

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Modal open={open} onClose={() => setOpen(false)} title="New inquiry">
        <input aria-label="first field" />
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('exposes a labelled modal dialog when open', () => {
    render(
      <Modal open onClose={() => {}} title="New inquiry">
        <p>body</p>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'New inquiry' })).toBeInTheDocument();
  });

  it('is not rendered when closed', () => {
    render(
      <Modal open={false} onClose={() => {}} title="New inquiry">
        <p>body</p>
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    // Return-focus-to-trigger is provided by React Aria but is unreliable to
    // assert under jsdom; it is verified at the Playwright (browser) layer.
    const user = userEvent.setup();
    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    await user.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes when the Close control is activated', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="New inquiry">
        <p>body</p>
      </Modal>,
    );
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Drawer', () => {
  it('renders a dialog when open and closes via Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title={<span>Quick view</span>}>
        <p>drawer body</p>
      </Drawer>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
