import axe from 'axe-core';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AirWiseContext } from '../src/hooks/airWiseContext';
import { DashboardLayout } from '../src/layouts/DashboardLayout';
import { HomePage } from '../src/pages/HomePage';
import { FamilyPage } from '../src/pages/FamilyPage';
import { DailyPlanPage } from '../src/pages/DailyPlanPage';
import { IndoorHacksPage } from '../src/pages/IndoorHacksPage';
import { ImpactPage } from '../src/pages/ImpactPage';
import { CommunityPage } from '../src/pages/CommunityPage';
import { AiAssistantPanel } from '../src/components/AiAssistantPanel';
import { LocationModal } from '../src/components/LocationModal';
import { FamilyMemberModal } from '../src/components/FamilyMemberModal';
import { CommunityReportModal } from '../src/components/CommunityReportModal';
import { initialIndoorHacks } from '../src/data/recommendations';
import { initialImpactActions } from '../src/data/impact';

function createStoreMock(overrides = {}) {
  return {
    currentLocation: { city: 'Delhi', region: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
    airQuality: {
      aqi: 175,
      aqiScale: 'US AQI (Live telemetry)',
      category: 'Unhealthy',
      summary: 'Higher pollution today.',
      mainPollutant: 'PM2.5',
      pm25: 72,
      pm10: 110,
      timestamp: 'Updated just now',
      sourceNote: 'Live telemetry',
      dispersionNote: 'Light 6 km/h wind slows dispersion.',
      bestWindow: {
        timeRange: '12:00 PM – 3:00 PM',
        headline: 'Better daytime window',
        why: 'Midday mixing.',
        suggestedUses: ['Quick errands'],
      },
      dailyTimeline: [
        {
          id: 'slot-1',
          timeRange: '12:00–3:00 PM',
          level: 'better',
          badgeLabel: 'Better window',
          aqiEstimate: '~110 US AQI',
          headline: 'Brief outdoor window',
          whatToDo: 'Take short walks around midday.',
          whatIsHappening: 'Daytime warming lifts haze.',
          why: 'Avoids morning inversion.',
          impact: 'Lowers exposure.',
          relevantCategories: ['senior', 'home'],
          audienceTags: ['Seniors'],
        },
      ],
    },
    weather: { temperature: 21, humidity: 58, windSpeed: 6, timestamp: 'Updated just now' },
    isLoadingConditions: false,
    conditionsError: null,
    dailyTimeline: [
      {
        id: 'slot-1',
        timeRange: '12:00–3:00 PM',
        level: 'better',
        badgeLabel: 'Better window',
        aqiEstimate: '~110 US AQI',
        headline: 'Brief outdoor window',
        whatToDo: 'Take short walks around midday.',
        whatIsHappening: 'Daytime warming lifts haze.',
        why: 'Avoids morning inversion.',
        impact: 'Lowers exposure.',
        relevantCategories: ['senior', 'home'],
        audienceTags: ['Seniors'],
      },
    ],
    communityZones: [
      {
        id: 'zone-home',
        name: 'Your Area',
        subtitle: 'Connaught Place',
        aqi: 175,
        status: 'Unhealthy',
        lat: 28.6139,
        lon: 77.209,
        dominantFactor: 'Live PM2.5: 72 ug/m3',
        guidance: 'Limit prolonged outdoor exertion.',
      },
    ],
    isLoadingZones: false,
    zonesError: null,
    familyMembers: [
      {
        id: 'fam-1',
        name: 'Asha',
        age: 64,
        occupation: 'Retired',
        commute: 'None',
        outdoorActivity: 'Short walk',
        preferences: 'Dust sensitivity',
        avatarBg: '#CCFBF1',
        avatarColor: '#0F766E',
        category: 'senior',
        recommendation: 'Walk briefly around midday.',
        why: 'Morning inversion traps particulates.',
        impactNote: 'Reduces PM2.5 inhalation.',
        adopted: false,
      },
    ],
    isGeneratingPlan: false,
    planError: null,
    indoorHacks: initialIndoorHacks,
    appliedHackIds: ['hack-windows'],
    impactActions: initialImpactActions,
    adoptedImpactIds: ['imp-bike-bus'],
    communityReports: [
      {
        id: 'rep-1',
        typeId: 'construction',
        typeLabel: 'Construction dust',
        zoneName: 'Connaught Place',
        locationDetail: 'Outer Circle',
        note: 'Uncovered demolition debris',
        latitude: 28.62,
        longitude: 77.21,
        timeAgo: 'Just now',
        confirmations: 1,
        confirmedByMe: true,
      },
    ],
    notifications: [],
    assistantMessages: [],
    isAssistantThinking: false,
    isAiAvailable: true,
    selectLocation: vi.fn(),
    refreshConditions: vi.fn(),
    refreshAiFamilyPlan: vi.fn(),
    toggleFamilyAdopted: vi.fn(),
    saveFamilyMember: vi.fn(),
    removeFamilyMember: vi.fn(),
    toggleHackApplied: vi.fn(),
    toggleImpactAdopted: vi.fn(),
    addCommunityReport: vi.fn(),
    toggleConfirmReport: vi.fn(),
    markAllNotificationsRead: vi.fn(),
    sendAssistantMessage: vi.fn(),
    clearAssistantMessages: vi.fn(),
    ...overrides,
  };
}

async function assertNoAxeViolations(container, { checkRegion = false } = {}) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not implement canvas/layout color computation
      'color-contrast': { enabled: false },
      region: { enabled: checkRegion },
    },
  });
  expect(results.violations).toEqual([]);
}

function renderDashboardRoute(initialRoute, store) {
  return render(
    <AirWiseContext.Provider value={store}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/family" element={<FamilyPage />} />
            <Route path="/daily-plan" element={<DailyPlanPage />} />
            <Route path="/indoor-hacks" element={<IndoorHacksPage />} />
            <Route path="/impact" element={<ImpactPage />} />
            <Route path="/community" element={<CommunityPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AirWiseContext.Provider>
  );
}

describe('Automated WCAG 2.2 AA Accessibility Audits (axe-core)', () => {
  it('passes axe-core checks with region rule enabled across full DashboardLayout routes including empty FamilyPage and CommunityPage', async () => {
    const routes = [
      { path: '/', store: createStoreMock() },
      { path: '/family', store: createStoreMock({ familyMembers: [] }) },
      { path: '/family', store: createStoreMock() },
      { path: '/daily-plan', store: createStoreMock() },
      { path: '/indoor-hacks', store: createStoreMock() },
      { path: '/impact', store: createStoreMock() },
      { path: '/community', store: createStoreMock() },
    ];

    for (const { path, store } of routes) {
      const { container, unmount } = renderDashboardRoute(path, store);
      await assertNoAxeViolations(container, { checkRegion: true });
      unmount();
    }
  });

  it('passes axe-core checks with region rule enabled on standalone CommunityPage and open modals inside DashboardLayout', async () => {
    const store = createStoreMock();
    const standaloneCommunity = render(
      <AirWiseContext.Provider value={store}>
        <MemoryRouter>
          <CommunityPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );
    await assertNoAxeViolations(standaloneCommunity.container, { checkRegion: true });
    standaloneCommunity.unmount();

    // Open LocationModal inside DashboardLayout
    const locationShell = renderDashboardRoute('/', store);
    fireEvent.click(screen.getByRole('button', { name: /Change location/i }));
    await assertNoAxeViolations(locationShell.container, { checkRegion: true });
    locationShell.unmount();

    // Open FamilyMemberModal inside empty FamilyPage + DashboardLayout
    const emptyFamilyShell = renderDashboardRoute('/family', createStoreMock({ familyMembers: [] }));
    fireEvent.click(screen.getAllByRole('button', { name: /Add family member/i })[0]);
    await assertNoAxeViolations(emptyFamilyShell.container, { checkRegion: true });
    emptyFamilyShell.unmount();

    // Open CommunityReportModal inside CommunityPage + DashboardLayout
    const communityShell = renderDashboardRoute('/community', store);
    fireEvent.click(screen.getByRole('button', { name: /Submit local report/i }));
    await assertNoAxeViolations(communityShell.container, { checkRegion: true });
    communityShell.unmount();
  });

  it('passes axe-core checks on isolated AiAssistantPanel, LocationModal, FamilyMemberModal, and CommunityReportModal', async () => {
    const store = createStoreMock();

    const aiView = render(
      <AirWiseContext.Provider value={store}>
        <AiAssistantPanel isOpen={true} onClose={vi.fn()} />
      </AirWiseContext.Provider>
    );
    await assertNoAxeViolations(aiView.container, { checkRegion: true });
    aiView.unmount();

    const modalView = render(
      <LocationModal
        isOpen={true}
        onClose={vi.fn()}
        cityQuery="delhi"
        onCityQueryChange={vi.fn()}
        onSearchSubmit={vi.fn()}
        onUseBrowserLocation={vi.fn()}
        onPickLocation={vi.fn()}
        searchingCity={false}
        geolocating={false}
        searchError=""
        cityResults={[
          { id: 'd1', city: 'Delhi', formatted: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
        ]}
      />
    );
    await assertNoAxeViolations(modalView.container, { checkRegion: false });
    modalView.unmount();

    const familyModalView = render(
      <FamilyMemberModal
        isOpen={true}
        onClose={vi.fn()}
        form={{
          id: null,
          name: '',
          age: '',
          occupation: '',
          commute: 'Public transport',
          outdoorActivity: '',
          preferences: '',
        }}
        formError=""
        onFormChange={vi.fn()}
        onSubmit={vi.fn()}
      />
    );
    await assertNoAxeViolations(familyModalView.container, { checkRegion: false });
    familyModalView.unmount();

    const reportModalView = render(
      <CommunityReportModal
        isOpen={true}
        onClose={vi.fn()}
        city="Delhi"
        form={{
          typeId: 'smoke',
          zoneName: 'Central Delhi',
          locationDetail: '',
          note: '',
        }}
        formError=""
        onFormChange={vi.fn()}
        onSubmit={vi.fn()}
      />
    );
    await assertNoAxeViolations(reportModalView.container, { checkRegion: false });
    reportModalView.unmount();
  });
});
