import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { BrandKitStyle } from './brand/BrandKitStyle';
import { usePersonal } from './data/store';
import { BrandKitPage } from './pages/BrandKit';
import { ConceptsPage } from './pages/Concepts';
import { FollowsPage } from './pages/Follows';
import { HubByTemplate, HubPage } from './pages/Hub';
import { ImportPage } from './pages/Import';
import { LibraryPage } from './pages/Library';
import { OnboardingPage } from './pages/Onboarding';
import { PeoplePage } from './pages/People';
import { PlaceholderPage } from './pages/Placeholder';
import { PlanPage } from './pages/Plan';
import { SettingsPage } from './pages/Settings';
import { TodayPage } from './pages/Today';
import { WelcomePage } from './pages/Welcome';
import { DensityProvider } from '@px/design-system';
import { PersonalShell, useRootDensity } from './shell/PersonalShell';

/** First run is one decision at a time: spacious density (SX-DS-01 §7). */
function FirstRun({ children }: { children: ReactNode }) {
  useRootDensity('spacious');
  return (
    <DensityProvider density="spacious" className="h-full">
      {children}
    </DensityProvider>
  );
}

/** Account required before any functional action (P04-D05); onboarding runs before the shell. */
export function App() {
  const account = usePersonal((s) => s.account.status);
  const onboarding = usePersonal((s) => s.onboarding.status);

  if (account === 'none') {
    return (
      <>
        <BrandKitStyle />
        <FirstRun>
          <Routes>
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="*" element={<Navigate to="/welcome" replace />} />
          </Routes>
        </FirstRun>
      </>
    );
  }
  if (onboarding !== 'done') {
    return (
      <>
        <BrandKitStyle />
        <FirstRun>
          <Routes>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="*" element={<Navigate to="/onboarding" replace />} />
          </Routes>
        </FirstRun>
      </>
    );
  }

  return (
    <>
      <BrandKitStyle />
      <PersonalShell>
        <Routes>
          <Route path="/" element={<Navigate to="/today" replace />} />
          <Route path="/welcome" element={<Navigate to="/today" replace />} />
          <Route path="/onboarding" element={<Navigate to="/today" replace />} />
          <Route path="/today" element={<TodayPage />} />
          <Route path="/hubs" element={<Navigate to="/library" replace />} />
          <Route path="/hubs/t/:template" element={<HubByTemplate />} />
          <Route path="/hubs/:hubId" element={<HubPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/follows" element={<FollowsPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/people" element={<PeoplePage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/brand" element={<BrandKitPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/concepts" element={<ConceptsPage />} />
          <Route path="*" element={<PlaceholderPage title="Page not found" intro="That address doesn't match a page in this prototype." phase="no phase" />} />
        </Routes>
      </PersonalShell>
    </>
  );
}
