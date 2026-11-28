import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AirWiseProvider } from './hooks/AirWiseProvider';
import { DashboardLayout } from './layouts/DashboardLayout';
import { HomePage } from './pages/HomePage';

const FamilyPage = lazy(() =>
  import('./pages/FamilyPage').then((mod) => ({ default: mod.FamilyPage }))
);
const DailyPlanPage = lazy(() =>
  import('./pages/DailyPlanPage').then((mod) => ({ default: mod.DailyPlanPage }))
);
const IndoorHacksPage = lazy(() =>
  import('./pages/IndoorHacksPage').then((mod) => ({ default: mod.IndoorHacksPage }))
);
const ImpactPage = lazy(() =>
  import('./pages/ImpactPage').then((mod) => ({ default: mod.ImpactPage }))
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((mod) => ({ default: mod.CommunityPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      className="card"
      role="status"
      aria-live="polite"
      style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--text-muted)' }}
    >
      Loading view…
    </div>
  );
}

export default function App() {
  return (
    <AirWiseProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/family" element={<FamilyPage />} />
              <Route path="/daily-plan" element={<DailyPlanPage />} />
              <Route path="/indoor-hacks" element={<IndoorHacksPage />} />
              <Route path="/impact" element={<ImpactPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AirWiseProvider>
  );
}
