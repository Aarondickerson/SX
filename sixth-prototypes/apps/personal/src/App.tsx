import { Navigate, Route, Routes } from 'react-router-dom';
import { PersonalShell } from './shell/PersonalShell';
import { TodayPage } from './pages/Today';
import { HubPage } from './pages/Hub';
import { SettingsPage } from './pages/Settings';
import { PlaceholderPage } from './pages/Placeholder';

export function App() {
  return (
    <PersonalShell>
      <Routes>
        <Route path="/" element={<Navigate to="/today" replace />} />
        <Route path="/today" element={<TodayPage />} />
        <Route path="/hubs/:hubId" element={<HubPage />} />
        <Route
          path="/library"
          element={<PlaceholderPage title="Library" intro="Templates, Hub kits and brand kits you can start from, plus the topics you follow." />}
        />
        <Route
          path="/people"
          element={<PlaceholderPage title="People & sharing" intro="Members, roles and invitations; what's shared and what stays private; simulated child accounts with adult approval." />}
        />
        <Route
          path="/plan"
          element={<PlaceholderPage title="Plan & usage" intro="Your plan, the complimentary Sixth allowance and how much is used, and add-ons. Every price shown is illustrative." />}
        />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<PlaceholderPage title="Page not found" intro="That address doesn't match a page in this prototype." phase="no phase" />} />
      </Routes>
    </PersonalShell>
  );
}
