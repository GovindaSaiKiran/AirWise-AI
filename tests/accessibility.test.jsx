import axe from 'axe-core';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AirWiseContext } from '../src/hooks/airWiseContext';
import { HomePage } from '../src/pages/HomePage';
import { FamilyPage } from '../src/pages/FamilyPage';
import { DailyPlanPage } from '../src/pages/DailyPlanPage';
import { IndoorHacksPage } from '../src/pages/IndoorHacksPage';
import { ImpactPage } from '../src/pages/ImpactPage';
import { CommunityPage } from '../src/pages/CommunityPage';
import { AiAssistantPanel } from '../src/components/AiAssistantPanel';
import { LocationModal } from '../src/components/LocationModal';
import { initialIndoorHacks } from '../src/data/recommendations';
import { initialImpactActions } from '../src/data/impact';

function createStoreMock() {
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
    communityZones: [],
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
    communityReports: [],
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
  };
}

async function assertNoAxeViolations(container) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not implement canvas/layout color computation
      'color-contrast': { enabled: false },
      // Isolated component snippets sit outside full page <main> wrapper
      region: { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('Automated WCAG 2.2 AA Accessibility Audits (axe-core)', () => {
  it('passes axe-core checks on all 6 application pages including CommunityPage', async () => {
    const store = createStoreMock();
    const pages = [
      <HomePage key="home" />,
      <FamilyPage key="family" />,
      <DailyPlanPage key="plan" />,
      <IndoorHacksPage key="hacks" />,
      <ImpactPage key="impact" />,
      <CommunityPage key="community" />,
    ];

    for (const page of pages) {
      const { container, unmount } = render(
        <AirWiseContext.Provider value={store}>
          <MemoryRouter>{page}</MemoryRouter>
        </AirWiseContext.Provider>
      );
      await assertNoAxeViolations(container);
      unmount();
    }
  });

  it('passes axe-core checks on AiAssistantPanel and LocationModal', async () => {
    const store = createStoreMock();

    const aiView = render(
      <AirWiseContext.Provider value={store}>
        <AiAssistantPanel isOpen={true} onClose={vi.fn()} />
      </AirWiseContext.Provider>
    );
    await assertNoAxeViolations(aiView.container);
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
    await assertNoAxeViolations(modalView.container);
    modalView.unmount();
  });
});
