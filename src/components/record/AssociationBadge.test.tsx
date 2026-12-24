import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const unlink = vi.fn();
let associations = [
  { id: 'as1', inquiryId: 'c_new', personId: 'c_jamie', createdAt: '2026-12-23T15:00:00Z' },
];
vi.mock('@/lib/data', () => ({
  useAssociations: () => ({ associations, isLoading: false, isError: false }),
  useContactsData: () => ({
    contacts: [
      { id: 'c_new', firstName: 'Jamie', lastName: 'Lee', createdAt: '2026-12-23T15:00:00Z' },
      { id: 'c_jamie', firstName: 'Jamie', lastName: 'Lee', createdAt: '2025-01-01T00:00:00Z' },
    ],
  }),
  useUnlinkAssociation: () => ({ unlink, isPending: false, error: null }),
}));

import { AssociationBadges } from './AssociationBadge';

const renderFor = (contactId: string) =>
  render(
    <MemoryRouter>
      <AssociationBadges contactId={contactId} />
    </MemoryRouter>,
  );

describe('AssociationBadges', () => {
  beforeEach(() => {
    unlink.mockReset();
    associations = [{ id: 'as1', inquiryId: 'c_new', personId: 'c_jamie', createdAt: '2026-12-23T15:00:00Z' }];
  });

  it('on the person record, names the inquiry date and says it is not a merge', () => {
    renderFor('c_jamie');
    const badge = screen.getByRole('group', { name: 'Association' });
    expect(badge).toHaveTextContent('Linked to inquiry from Dec 23');
    expect(badge).toHaveTextContent('associated, not merged');
    expect(screen.getByRole('link', { name: 'Linked to inquiry from Dec 23' })).toHaveAttribute('href', '/patients/c_new');
  });

  it('on the inquiry record, names the linked person', () => {
    renderFor('c_new');
    expect(screen.getByRole('link', { name: 'Linked to Jamie Lee' })).toHaveAttribute('href', '/patients/c_jamie');
  });

  it('Unlink removes the link and announces that both records are kept', async () => {
    unlink.mockResolvedValue(undefined);
    renderFor('c_jamie');
    await userEvent.click(screen.getByRole('button', { name: /^Unlink/ }));
    expect(unlink).toHaveBeenCalledWith('as1');
    expect(await screen.findByText('Link removed · both records kept')).toBeInTheDocument();
  });

  it('a failed unlink says the link is unchanged', async () => {
    unlink.mockRejectedValue(new Error('boom'));
    renderFor('c_jamie');
    await userEvent.click(screen.getByRole('button', { name: /^Unlink/ }));
    expect(unlink).toHaveBeenCalled();
    expect(screen.getByRole('group', { name: 'Association' })).toBeInTheDocument();
  });

  it('renders nothing when there is no link', () => {
    associations = [];
    const { container } = renderFor('c_jamie');
    expect(container).toBeEmptyDOMElement();
  });
});
