import type { ReactNode } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppFrame, CollapsibleNav, DensityProvider, SimulatedTag, SixthMark, ThemeToggle, TopBar, useBreakpoint, useNavCollapsed, type NavItem } from '@px/design-system';
import { Foundations } from './pages/Foundations';
import { Components } from './pages/Components';
import { DensityPage } from './pages/Density';
import { Themes } from './pages/Themes';
import { Shells, ShellPreview } from './pages/Shells';
import { Hubs } from './pages/Hubs';

const NAV: Omit<NavItem, 'active'>[] = [
  { key: 'foundations', label: 'Foundations', icon: 'widget', to: '/', group: 'Foundation' },
  { key: 'components', label: 'Components and states', icon: 'list', to: '/components', group: 'Foundation' },
  { key: 'density', label: 'Density modes', icon: 'filter', to: '/density', group: 'Foundation' },
  { key: 'themes', label: 'Personalization themes', icon: 'sun', to: '/themes', group: 'Experience' },
  { key: 'shells', label: 'Responsive shells', icon: 'board', to: '/shells', group: 'Experience' },
  { key: 'hubs', label: 'Sixth-composed Hubs', icon: 'sparkle', to: '/hubs', group: 'Sixth' },
];

export function App() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/preview/')) {
    return (
      <Routes>
        <Route path="/preview/shell" element={<ShellPreview />} />
      </Routes>
    );
  }
  return <LabChrome pathname={pathname} />;
}

function LabChrome({ pathname }: { pathname: string }) {
  const bp = useBreakpoint();
  const [collapsed, setCollapsed] = useNavCollapsed('sixth.px.lab.nav', false);
  const isCollapsed = bp !== 'desktop' || collapsed;
  const items = NAV.map((n) => ({ ...n, active: n.to === '/' ? pathname === '/' : pathname.startsWith(n.to) }));
  const comfortable = (node: ReactNode) => (
    <DensityProvider density="comfortable" className="contents">
      {node}
    </DensityProvider>
  );
  return (
    <div className="h-full">
      <AppFrame
        navState={isCollapsed ? 'collapsed' : 'expanded'}
        sidebar={comfortable(<CollapsibleNav label="Design Lab" items={items} collapsed={isCollapsed} onCollapsedChange={setCollapsed} header={<SixthMark size={28} title="Sixth" />} />)}
        topbar={comfortable(
          <TopBar
            start={
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-semibold text-ink">Sixth Design Lab</span>
                <SimulatedTag>Dev only · not a product surface</SimulatedTag>
              </div>
            }
            end={<ThemeToggle />}
          />,
        )}
      >
        <Routes>
          <Route path="/" element={comfortable(<Foundations />)} />
          {/* No provider: shows the legacy defaults an app gets before it adopts a density. */}
          <Route path="/components" element={<Components />} />
          <Route path="/density" element={comfortable(<DensityPage />)} />
          <Route path="/themes" element={comfortable(<Themes />)} />
          <Route path="/shells" element={comfortable(<Shells />)} />
          <Route path="/hubs" element={comfortable(<Hubs />)} />
        </Routes>
      </AppFrame>
    </div>
  );
}
