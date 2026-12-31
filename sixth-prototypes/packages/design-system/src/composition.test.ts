import { describe, expect, it } from 'vitest';
import { forbiddenCategory, validateComposition, type CompositionRegistry } from './composition';
import { HUB_COMPONENTS } from './hub';

const registry: CompositionRegistry = {
  components: HUB_COMPONENTS,
  capabilities: ['task.create', 'visit.schedule'],
  views: ['list', 'board', 'calendar'],
  accents: { sixth: { accent: '#3b82f6', solid: '#1d4ed8', hover: '#1e40af', subtle: '#eff6ff' } },
  datasets: ['open-tasks', 'invoices'],
};

const valid = () => ({
  version: 1,
  id: 'week-hub',
  title: 'This week',
  density: 'comfortable',
  accent: 'sixth',
  view: 'list',
  sections: [
    {
      id: 'focus',
      title: 'Focus',
      blocks: [
        { id: 'due', component: 'metric', span: { sm: 4, md: 4, lg: 3 }, props: { label: 'Open', dataset: 'open-tasks' } },
        { id: 'tasks', component: 'list', span: { lg: 6 }, props: { title: 'Tasks', dataset: 'open-tasks', limit: 5 } },
        { id: 'add', component: 'action', capability: 'task.create', props: { label: 'Add a task' } },
      ],
    },
  ],
});

const codes = (input: unknown) => {
  const r = validateComposition(input, registry);
  return r.ok ? [] : r.errors.map((e) => `${e.code}${e.category ? `:${e.category}` : ''}@${e.path}`);
};

describe('validateComposition', () => {
  it('accepts a composition built only from registered parts', () => {
    const r = validateComposition(valid(), registry);
    expect(r.ok).toBe(true);
  });

  it('rejects components, capabilities, views, tokens and datasets that are not registered', () => {
    const c = valid();
    c.view = 'gantt';
    c.accent = '#ff00aa';
    c.sections[0].blocks[0].component = 'hero-banner';
    c.sections[0].blocks[1].props = { title: 'Tasks', dataset: 'payroll' } as never;
    c.sections[0].blocks[2].capability = 'payments.send';
    expect(codes(c)).toEqual(
      expect.arrayContaining([
        'unknown_view@$.view',
        'unknown_token@$.accent',
        'unknown_component@$.sections[0].blocks[0].component',
        'unknown_dataset@$.sections[0].blocks[1].props.dataset',
        'unknown_capability@$.sections[0].blocks[2].capability',
      ]),
    );
  });

  it.each([
    ['accessibility', { 'aria-hidden': true }],
    ['accessibility', { role: 'presentation' }],
    ['accessibility', { tabIndex: -1 }],
    ['navigation', { href: '/admin' }],
    ['navigation', { routes: ['/x'] }],
    ['responsive', { breakpoints: { md: 500 } }],
    ['responsive', { position: 'absolute' }],
    ['responsive', { hideOn: 'mobile' }],
    ['interaction', { onClick: 'run()' }],
    ['interaction', { skipConfirm: true }],
    ['interaction', { shortcut: 'mod+k' }],
    ['security', { permission: 'owner' }],
    ['styling', { style: { color: 'red' } }],
    ['styling', { className: 'p-[13px]' }],
    ['styling', { padding: 14 }],
  ])('rejects a %s override in block props: %j', (category, extra) => {
    const c = valid();
    c.sections[0].blocks[1].props = { ...c.sections[0].blocks[1].props, ...extra } as never;
    const r = validateComposition(c, registry);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.some((e) => e.code === 'forbidden_override' && e.category === category)).toBe(true);
  });

  it('rejects overrides at the root, section and block level too', () => {
    const c = { ...valid(), nav: [{ to: '/x' }], sections: [{ ...valid().sections[0], breakpoints: {} }] };
    (c.sections[0].blocks[0] as Record<string, unknown>).style = {};
    expect(codes(c)).toEqual(
      expect.arrayContaining(['forbidden_override:navigation@$.nav', 'forbidden_override:responsive@$.sections[0].breakpoints', 'forbidden_override:styling@$.sections[0].blocks[0].style']),
    );
  });

  it('keeps spans on the 4 / 8 / 12 grid and above each component minimum', () => {
    const c = valid();
    c.sections[0].blocks[0].span = { sm: 5, md: 4, lg: 3 };
    c.sections[0].blocks[1].span = { lg: 2 };
    (c.sections[0].blocks[2] as Record<string, unknown>).span = { xl: 4, width: 300 };
    expect(codes(c)).toEqual(
      expect.arrayContaining([
        'invalid_value@$.sections[0].blocks[0].span.sm',
        'invalid_value@$.sections[0].blocks[1].span.lg',
        'unknown_field@$.sections[0].blocks[2].span.xl',
        'forbidden_override:responsive@$.sections[0].blocks[2].span.width',
      ]),
    );
  });

  it('checks each component minimum on every tier, not only the 12-column one', () => {
    const board = (span: unknown) => ({ ...valid(), sections: [{ id: 's', title: 'Pipeline', blocks: [{ id: 'b', component: 'board', span, props: { title: 'Jobs', dataset: 'open-tasks' } }] }] });
    expect(codes(board({ sm: 1, md: 1 }))).toEqual(['invalid_value@$.sections[0].blocks[0].span.sm', 'invalid_value@$.sections[0].blocks[0].span.md']);
    expect(codes(board({ lg: 8 }))).toEqual([]);
    expect(codes(board({ lg: 8, md: 5 }))).toEqual(['invalid_value@$.sections[0].blocks[0].span.md']);
    const r = validateComposition(board({ sm: 1, md: 1 }), registry);
    expect(!r.ok && r.errors[0].message).toMatch(/Board needs at least 4 of 4 columns on small screens; this gives it 1/);
  });

  it('rejects titles that are blank, invisible or direction-overridden', () => {
    const titled = (title: string) => ({ ...valid(), title });
    expect(codes(titled('   '))).toEqual(['missing_value@$.title']);
    expect(codes(titled('\u200B\u200D\uFEFF'))).toEqual(['missing_value@$.title']);
    expect(codes(titled('Invoices \u202Efdp.exe'))).toEqual(['forbidden_override:security@$.title']);
    expect(codes(titled('Isolated \u2067text\u2069'))).toEqual(['forbidden_override:security@$.title']);
    const c = valid();
    c.sections[0].blocks[1].props = { title: '\u00A0 ', dataset: 'open-tasks', limit: 5 };
    expect(codes(c)).toEqual(['missing_value@$.sections[0].blocks[1].props.title']);
  });

  it('treats a bare "<" in prose as text and real tags as markup', () => {
    expect(codes({ ...valid(), title: 'Jobs x <b and a < b' })).toEqual([]);
    expect(codes({ ...valid(), title: 'Margin <5%' })).toEqual([]);
    expect(codes({ ...valid(), title: '<img src=x onerror=alert(1)>' })).toEqual(['forbidden_override:styling@$.title']);
    expect(codes({ ...valid(), title: 'Hi <!-- x' })).toEqual(['forbidden_override:styling@$.title']);
    expect(codes({ ...valid(), title: 'a </b> b' })).toEqual(['forbidden_override:styling@$.title']);
  });

  it('rejects markup, unknown fields, duplicate ids, bad density and limits', () => {
    const c = valid() as Record<string, unknown> & ReturnType<typeof valid>;
    c.title = '<b>Hub</b>';
    c.density = 'cosy';
    c.theme = 'neon';
    c.sections[0].blocks[1].id = 'due';
    c.sections[0].blocks[1].props = { title: 'x'.repeat(200), dataset: 'open-tasks' } as never;
    expect(codes(c)).toEqual(
      expect.arrayContaining([
        'forbidden_override:styling@$.title',
        'invalid_value@$.density',
        'unknown_field@$.theme',
        'duplicate_id@$.sections[0].blocks[1].id',
        'limit_exceeded@$.sections[0].blocks[1].props.title',
      ]),
    );
  });

  it('requires a capability on action blocks and refuses one elsewhere', () => {
    const c = valid();
    delete (c.sections[0].blocks[2] as Record<string, unknown>).capability;
    (c.sections[0].blocks[0] as Record<string, unknown>).capability = 'task.create';
    expect(codes(c)).toEqual(expect.arrayContaining(['missing_value@$.sections[0].blocks[2].capability', 'invalid_value@$.sections[0].blocks[0].capability']));
  });

  it('rejects non-objects and the wrong version', () => {
    expect(codes('hub')).toEqual(['invalid_shape@$']);
    expect(codes({ ...valid(), version: 2 })).toContain('unsupported_version@$.version');
  });
});

describe('forbiddenCategory', () => {
  it('classifies keys case- and separator-insensitively', () => {
    expect(forbiddenCategory('ARIA-label')).toBe('accessibility');
    expect(forbiddenCategory('z_index')).toBe('responsive');
    expect(forbiddenCategory('onKeyDown')).toBe('interaction');
    expect(forbiddenCategory('data-x')).toBe('styling');
    expect(forbiddenCategory('dataset')).toBeNull();
    expect(forbiddenCategory('onboarding')).toBeNull();
    expect(forbiddenCategory('title')).toBeNull();
  });
});
