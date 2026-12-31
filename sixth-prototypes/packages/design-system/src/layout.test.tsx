import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CollapsibleNav, DensityProvider, Grid, GridItem, PageHeader, resolveSpan, useDensity } from './layout';
import { Tabs } from './components';
import { validateComposition, type ValidatedComposition } from './composition';
import { HUB_COMPONENTS, HubRenderer } from './hub';
import { useState } from 'react';
import { ThemeProvider } from './theme';

describe('resolveSpan', () => {
  it('clamps each tier to its column count', () => {
    expect(resolveSpan({ sm: 9, md: 20, lg: 0 })).toEqual({ sm: 4, md: 8, lg: 1 });
  });
  it('derives the 8-column span from the 12-column span when omitted', () => {
    expect(resolveSpan({ lg: 6 })).toEqual({ sm: 4, md: 4, lg: 6 });
    expect(resolveSpan()).toEqual({ sm: 4, md: 8, lg: 12 });
  });
});

describe('DensityProvider', () => {
  function Probe() {
    return <span>{useDensity() ?? 'none'}</span>;
  }
  it('sets data-density and context; nearest provider wins', () => {
    const { container } = render(
      <DensityProvider density="compact">
        <Probe />
        <DensityProvider density="spacious">
          <Probe />
        </DensityProvider>
      </DensityProvider>,
    );
    expect(container.querySelector('[data-density="compact"]')).toBeTruthy();
    expect(screen.getAllByText(/compact|spacious/).map((n) => n.textContent)).toEqual(['compact', 'spacious']);
  });
  it('reports none outside a provider', () => {
    render(<Probe />);
    expect(screen.getByText('none')).toBeInTheDocument();
  });
});

describe('Grid', () => {
  it('passes resolved spans as CSS variables', () => {
    const { container } = render(
      <Grid>
        <GridItem span={{ lg: 4 }}>a</GridItem>
      </Grid>,
    );
    const item = container.querySelector('.sx-col') as HTMLElement;
    expect(item.style.getPropertyValue('--sx-span-lg')).toBe('4');
    expect(item.style.getPropertyValue('--sx-span-md')).toBe('3');
    expect(container.querySelector('.sx-container > .sx-grid')).toBeTruthy();
  });
});

describe('PageHeader', () => {
  it('keeps the tab row inside the header so they share one left edge', () => {
    const { container } = render(<PageHeader title="Customers" tabs={<div>tabs</div>} />);
    expect(container.querySelector('[data-anchor="page-header"] [data-anchor="page-tabs"]')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Customers' })).toBeInTheDocument();
  });
});

describe('CollapsibleNav', () => {
  function Harness() {
    const [c, setC] = useState(false);
    return (
      <MemoryRouter>
        <CollapsibleNav
          collapsed={c}
          onCollapsedChange={setC}
          items={[
            { key: 'today', label: 'Today', icon: 'today', to: '/', active: true },
            { key: 'work', label: 'Work', icon: 'work', to: '/work' },
          ]}
        />
      </MemoryRouter>
    );
  }
  it('collapses to icons and keeps names and the active page exposed', () => {
    render(<Harness />);
    const toggle = screen.getByRole('button', { name: 'Collapse navigation' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Work' })).toBeInTheDocument();
  });
  it('puts every icon in the same slot so icons share one axis', () => {
    const { container } = render(<Harness />);
    const slots = [...container.querySelectorAll('[data-nav-icon]')];
    expect(slots.length).toBeGreaterThan(1);
    expect(new Set(slots.map((s) => s.className)).size).toBe(1);
  });
});

describe('Tabs', () => {
  it('moves with arrow keys', () => {
    function T() {
      const [v, setV] = useState<'a' | 'b'>('a');
      return <Tabs idBase="t" label="Sections" value={v} onChange={setV} tabs={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} />;
    }
    render(<T />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'A' }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('HubRenderer', () => {
  it('renders a validated composition from registered components only', () => {
    const registry = { components: HUB_COMPONENTS, capabilities: ['task.create'], views: ['list' as const], accents: {}, datasets: ['tasks'] };
    const r = validateComposition(
      {
        version: 1,
        id: 'h',
        title: 'Week',
        sections: [{ id: 's', title: 'Focus', blocks: [{ id: 'l', component: 'list', props: { title: 'Tasks', dataset: 'tasks' } }] }],
      },
      registry,
    );
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    render(
      <ThemeProvider storageKey="t">
        <HubRenderer composition={r.value} registry={registry} datasets={{ tasks: [{ id: '1', title: 'Call the plumber' }] }} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Week' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Focus' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'Tasks' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByText('Call the plumber')).toBeInTheDocument();
    expect(document.querySelector('[data-density="comfortable"]')).toBeTruthy();
  });

  it('revalidates at render and shows nothing from a composition that fails governance', () => {
    const registry = { components: HUB_COMPONENTS, capabilities: [], views: ['list' as const], accents: {}, datasets: ['tasks'] };
    const forged = {
      version: 1,
      id: 'h',
      title: '   ',
      sections: [{ id: 's', title: 'Focus', blocks: [{ id: 'b', component: 'board', span: { sm: 1, md: 1 }, props: { title: 'Secret board', dataset: 'tasks' } }] }],
    } as unknown as ValidatedComposition;
    render(
      <ThemeProvider storageKey="t">
        <HubRenderer composition={forged} registry={registry} datasets={{ tasks: [{ id: '1', title: 'Call the plumber' }] }} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent("This Hub can't be shown");
    expect(screen.queryByText('Secret board')).toBeNull();
    expect(screen.queryByText('Call the plumber')).toBeNull();
  });

  it('uses h1 for the Hub title only when the Hub is the page', () => {
    const registry = { components: HUB_COMPONENTS, capabilities: [], views: ['list' as const], accents: {}, datasets: [] };
    const r = validateComposition({ version: 1, id: 'h', title: 'Week', sections: [{ id: 's', title: 'Focus', blocks: [{ id: 'n', component: 'note', props: { title: 'Hi', body: 'x' } }] }] }, registry);
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    render(
      <ThemeProvider storageKey="t">
        <HubRenderer composition={r.value} registry={registry} datasets={{}} headingLevel={1} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Week' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Focus' })).toBeInTheDocument();
  });
});
