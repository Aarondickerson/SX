import { checkPermission, createRegistry, needsConfirmation, validateInputs, type Actor, type CapabilityContract } from './contracts';
import { search } from './search';

const base: CapabilityContract = {
  id: 'x.task.create',
  version: 1,
  product: 'business',
  label: 'Create a task',
  summary: '',
  context: 'business',
  risk: 'reversible',
  surfaces: ['direct', 'intelligence'],
  inputs: [
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'due', label: 'Due', type: 'datetime' },
  ],
  requires: ['tasks.write'],
  idempotent: true,
};
const actor: Actor = { id: 'u1', name: 'Maria', product: 'business', role: 'office_manager', roleLabel: 'office manager', permissions: ['tasks.write'], contexts: ['business'] };

describe('capability contracts', () => {
  it('confirms consequential actions by default and honours overrides', () => {
    expect(needsConfirmation(base)).toBe(false);
    expect(needsConfirmation({ ...base, risk: 'consequential' })).toBe(true);
    expect(needsConfirmation({ ...base, risk: 'consequential', confirm: false })).toBe(false);
  });

  it('returns a reason for every denial', () => {
    expect(checkPermission(base, actor, 'intelligence')).toEqual({ allowed: true, needsConfirmation: false });
    expect(checkPermission({ ...base, deferred: { reason: 'later' } }, actor, 'direct')).toMatchObject({ allowed: false, reason: 'deferred' });
    expect(checkPermission({ ...base, surfaces: ['direct'] }, actor, 'intelligence')).toMatchObject({ allowed: false, reason: 'surface' });
    expect(checkPermission({ ...base, context: 'household' }, actor, 'direct')).toMatchObject({ allowed: false, reason: 'context' });
    expect(checkPermission(base, { ...actor, permissions: [] }, 'direct')).toMatchObject({ allowed: false, reason: 'permission' });
    expect(checkPermission(base, { ...actor, permissions: '*' }, 'direct')).toMatchObject({ allowed: true });
  });

  it('validates required and typed inputs', () => {
    expect(validateInputs(base, { title: '  ' })).toEqual(['Title is required.']);
    expect(validateInputs(base, { title: 'Call', due: 'not a date' })).toEqual(["Due isn't a valid date."]);
    expect(validateInputs(base, { title: 'Call', due: '2027-01-04T09:00:00Z' })).toEqual([]);
  });

  it('rejects duplicate ids and filters by product', () => {
    expect(() => createRegistry([base, base])).toThrow(/Duplicate/);
    const r = createRegistry([base, { ...base, id: 'p.one', product: 'personal' }, { ...base, id: 's.one', product: 'shared' }]);
    expect(r.forProduct('personal').map((c) => c.id)).toEqual(['p.one', 's.one']);
  });
});

describe('search', () => {
  const docs = [
    { id: '1', kind: 'Patient', title: 'Jordan Rivera', subtitle: '555-0101', href: '/c/1' },
    { id: '2', kind: 'Task', title: 'Confirm appointment', keywords: 'jordan', href: '/t' },
    { id: '3', kind: 'Page', title: 'Reports', href: '/reports' },
  ];
  it('ranks title matches first and matches keywords', () => {
    const r = search(docs, 'jord');
    expect(r.map((x) => x.id)).toEqual(['1', '2']);
  });
  it('returns nothing for an empty query', () => {
    expect(search(docs, '  ')).toEqual([]);
  });
});
