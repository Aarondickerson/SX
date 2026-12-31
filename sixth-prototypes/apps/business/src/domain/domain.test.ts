import { businessStore, customers, inquiries } from '../data/store';
import { accentFor, customAccent, defaultConfig, diffConfig } from '../data/config';
import { associateInquiry, commitDraft, createFromInquiry, createTask, deleteCustomer, editDraft, revertTo, setTaskDone, unlinkInquiry } from './actions';
import { DUPLICATE_GATE, identify, needsConfirmation } from './identify';
import { notificationsFor, overdueNotice } from './notifications';
import { computeMetrics } from './metrics';
import { bucketOf } from '../components/taskItems';

describe('identify', () => {
  beforeEach(() => businessStore.reset());

  it('ranks a same-phone inquiry above the gate, with reasons', () => {
    const [top] = identify(inquiries.get('inq_jrivera')!, customers.list());
    expect(top.customer.id).toBe('cus_jordan');
    expect(top.score).toBeGreaterThanOrEqual(DUPLICATE_GATE);
    expect(top.reasons.map((r) => r.label)).toContain('Phone matches exactly');
  });

  it('holds "create new" for an exact full-name match without a phone match', () => {
    const [top] = identify({ name: 'morgan  ellis', phone: '(281) 555-0111' }, customers.list());
    expect(top.customer.id).toBe('cus_morgan');
    expect(top.score).toBeLessThan(DUPLICATE_GATE);
    expect(top.exactName).toBe(true);
    expect(needsConfirmation(top)).toBe(true);
  });

  it('does not hold "create new" for a partial name match', () => {
    const [top] = identify({ name: 'Morgan Fields', phone: '(281) 555-0112' }, customers.list());
    expect(top.exactName).toBe(false);
    expect(needsConfirmation(top)).toBe(false);
  });

  it('finds nobody for an unknown person', () => {
    expect(identify({ name: 'Taylor Brooks', phone: '(281) 555-0133' }, customers.list())).toEqual([]);
  });
});

describe('connected records', () => {
  beforeEach(() => businessStore.reset());

  it('association is reversible and never merges', () => {
    const before = customers.list().length;
    associateInquiry('inq_jrivera', 'cus_jordan', 'Maria Lopez');
    expect(inquiries.get('inq_jrivera')).toMatchObject({ status: 'linked', customerId: 'cus_jordan', resolution: 'associated' });
    unlinkInquiry('inq_jrivera', 'Maria Lopez');
    expect(inquiries.get('inq_jrivera')).toMatchObject({ status: 'new', customerId: undefined });
    expect(customers.list().length).toBe(before);
  });

  it('creating from an inquiry is idempotent', () => {
    const a = createFromInquiry('inq_taylor', { name: 'Taylor Brooks' }, 'Maria Lopez');
    const b = createFromInquiry('inq_taylor', { name: 'Taylor Brooks' }, 'Maria Lopez');
    expect(a.id).toBe(b.id);
  });

  it('completing a follow-up stamps it and logs it on the person', () => {
    const t = createTask({ title: 'Call back', kind: 'follow_up', customerId: 'cus_dana', due: new Date().toISOString(), owner: 'Maria Lopez' }, 'Maria Lopez');
    const done = setTaskDone(t.id, true, 'Maria Lopez');
    expect(done.completedAt).toBeTruthy();
    expect(businessStore.getState().activity.some((a) => a.customerId === 'cus_dana' && a.text.startsWith('Completed "Call back"'))).toBe(true);
  });

  it('deleting a person removes their follow-ups and sends linked inquiries back to review', () => {
    deleteCustomer('cus_priya', 'Maria Lopez');
    const s = businessStore.getState();
    expect(s.tasks.some((t) => t.customerId === 'cus_priya')).toBe(false);
    expect(inquiries.get('inq_old')).toMatchObject({ status: 'new', customerId: undefined });
  });
});

describe('configuration', () => {
  beforeEach(() => businessStore.reset());

  it('describes changes in plain language', () => {
    const a = defaultConfig();
    const b = { ...a, brand: { ...a.brand, accentPreset: 'teal' as const }, modules: { ...a.modules, reports: false } };
    expect(diffConfig(a, b)).toEqual(['Accent colour: Sixth blue (default) → Lagoon teal', 'Basic reports module: on → off']);
  });

  it('a draft equal to the committed config is dropped', () => {
    editDraft((c) => ({ ...c, modules: { ...c.modules, reports: false } }));
    expect(businessStore.getState().draft).not.toBeNull();
    editDraft((c) => ({ ...c, modules: { ...c.modules, reports: true } }));
    expect(businessStore.getState().draft).toBeNull();
  });

  it('commit makes a version; restore adds another instead of rewriting history', () => {
    editDraft((c) => ({ ...c, modules: { ...c.modules, schedule: false } }));
    commitDraft(['Schedule module: on → off'], 'Pat Morgan');
    expect(businessStore.getState().config.modules.schedule).toBe(false);
    revertTo(1, 'Pat Morgan');
    const s = businessStore.getState();
    expect(s.config.modules.schedule).toBe(true);
    expect(s.versions.map((v) => v.version)).toEqual([1, 2, 3]);
  });

  it('custom accents are contrast-checked, with a readable dark variant', () => {
    expect(customAccent('#FFE066').ok).toBe(false);
    const ok = customAccent('#0E7490');
    expect(ok.ok).toBe(true);
    const cfg = { ...defaultConfig(), brand: { ...defaultConfig().brand, accentPreset: 'custom' as const, customAccent: '#0E7490' } };
    expect(accentFor(cfg).light.solid).toBe('#0E7490');
  });

  it('custom accents are checked in dark mode too, on raised surfaces, with a reason', () => {
    const navy = customAccent('#000088');
    expect(navy.ok).toBe(false);
    if (navy.ok) return;
    expect(navy.checks?.light.ok).toBe(true);
    expect(navy.checks?.dark.ok).toBe(false);
    expect(navy.problems[0]).toMatch(/In dark mode it reads [\d.]+:1 as text on the raised surface/);

    const ink = customAccent('#0A0A0A');
    expect(ink.ok).toBe(false);
    if (!ink.ok) expect(ink.problems.join(' ')).toMatch(/almost grey/);

    const teal = customAccent('#0E7490');
    expect(teal.ok && teal.checks.dark.ok).toBe(true);
  });
});

describe('metrics', () => {
  beforeEach(() => businessStore.reset());

  it('keeps unknown distinct from zero and is deterministic', () => {
    const now = Date.now();
    const a = computeMetrics(businessStore.getState(), now);
    const b = computeMetrics(businessStore.getState(), now);
    expect(a).toEqual(b);
    expect(a.find((m) => m.id === 'show_rate')?.value.kind).toBe('unknown');
    expect(a.find((m) => m.id === 'overdue')?.value).toMatchObject({ kind: 'number' });
  });
});

describe('overdue notice', () => {
  beforeEach(() => businessStore.reset());

  it('is derived from live tasks and clears when they are done', () => {
    const s = businessStore.getState();
    const n = overdueNotice(s.tasks, s.customers, 'Maria Lopez');
    expect(n?.title).toBe('2 follow-ups are overdue');
    for (const t of s.tasks.filter((t) => !t.done && t.owner === 'Maria Lopez' && bucketOf(t) === 'overdue')) setTaskDone(t.id, true, 'Maria Lopez');
    const after = businessStore.getState();
    expect(overdueNotice(after.tasks, after.customers, 'Maria Lopez')).toBeNull();
  });

  it('follows the workspace setting', () => {
    const s = businessStore.getState();
    expect(notificationsFor(s, 'Maria Lopez', true).some((n) => n.id.startsWith('ovd:'))).toBe(true);
    expect(notificationsFor(s, 'Maria Lopez', false).some((n) => n.id.startsWith('ovd:'))).toBe(false);
  });
});
