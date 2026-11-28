import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AirWiseContext } from '../src/hooks/airWiseContext';
import { ImpactPage } from '../src/pages/ImpactPage';
import { DailyPlanPage } from '../src/pages/DailyPlanPage';
import { CommunityPage } from '../src/pages/CommunityPage';
import { LocationModal } from '../src/components/LocationModal';
import { ChatMarkdown } from '../src/components/ChatMarkdown';
import { initialImpactActions } from '../src/data/impact';

function createStore(overrides = {}) {
  return {
    currentLocation: { city: 'Delhi', region: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
    airQuality: {
      aqi: 182,
      aqiScale: 'US AQI (Live telemetry)',
      category: 'Unhealthy',
      summary: 'High particulate pollution.',
      mainPollutant: 'PM2.5',
      pm25: 76,
      pm10: 118,
      timestamp: 'Updated just now',
      bestWindow: {
        timeRange: '12:00 PM – 3:00 PM',
        headline: 'Better midday window',
        why: 'Daytime warming lifts surface haze.',
        suggestedUses: ['Quick errands'],
      },
      dailyTimeline: [
        {
          id: 'slot-morning-peak',
          timeRange: '6:00–9:00 AM',
          level: 'high',
          badgeLabel: 'High pollution',
          aqiEstimate: '~190 US AQI',
          headline: 'Keep outdoor exposure low.',
          whatToDo: 'Shift morning commute to enclosed transit.',
          whatIsHappening: 'Temperature inversion traps diesel and dust.',
          why: 'Morning peak concentrates PM2.5 near ground level.',
          impact: 'Lowers peak particulate inhalation.',
          relevantCategories: ['commute', 'fitness', 'senior'],
          audienceTags: ['Commuters', 'Seniors'],
        },
        {
          id: 'slot-midday-window',
          timeRange: '12:00–3:00 PM',
          level: 'better',
          badgeLabel: 'Better window',
          aqiEstimate: '~110 US AQI',
          headline: 'Brief outdoor window',
          whatToDo: 'Take short walks or air rooms briefly.',
          whatIsHappening: 'Midday sun increases atmospheric mixing.',
          why: 'Lower particulate density compared to dawn.',
          impact: 'Safest daytime window for essential errands.',
          relevantCategories: ['home', 'senior'],
          audienceTags: ['Home', 'Seniors'],
        },
      ],
    },
    weather: { temperature: 20, humidity: 58, windSpeed: 5, timestamp: 'Updated just now' },
    isLoadingConditions: false,
    conditionsError: null,
    dailyTimeline: [],
    communityZones: [
      {
        id: 'zone-home',
        name: 'Your neighborhood',
        subtitle: 'Connaught Place',
        aqi: 165,
        status: 'Unhealthy',
        lat: 28.6289,
        lon: 77.189,
        dominantFactor: 'Side-street dust',
        guidance: 'Keep windows closed during rush hour.',
      },
    ],
    isLoadingZones: false,
    zonesError: null,
    familyMembers: [],
    isGeneratingPlan: false,
    planError: null,
    indoorHacks: [],
    appliedHackIds: [],
    impactActions: initialImpactActions,
    adoptedImpactIds: [],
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
    ...overrides,
  };
}

describe('ImpactPage deterministic calculations & estimate framing', () => {
  it('computes progress deterministically for zero, partial, full, and invalid/empty boundary inputs', () => {
    const toggleImpactAdopted = vi.fn();

    // 0 adopted -> 0% and clear empty guidance
    const zeroStore = createStore({ adoptedImpactIds: [], toggleImpactAdopted });
    const { rerender } = render(
      <AirWiseContext.Provider value={zeroStore}>
        <MemoryRouter>
          <ImpactPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );

    expect(screen.getByText(`0 of ${initialImpactActions.length}`)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText(/Toggle any routine swap below/i)).toBeInTheDocument();
    expect(screen.getByText(/Estimated impact · Qualitative assumptions/i)).toBeInTheDocument();

    // Unknown/invalid IDs must not inflate count or produce NaN/negative
    const invalidStore = createStore({
      adoptedImpactIds: ['nonexistent-id', null, undefined],
      toggleImpactAdopted,
    });
    rerender(
      <AirWiseContext.Provider value={invalidStore}>
        <MemoryRouter>
          <ImpactPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    // Empty impactActions boundary must not divide by zero (no NaN / Infinity)
    const emptyActionsStore = createStore({
      impactActions: [],
      adoptedImpactIds: ['imp-bike-bus'],
      toggleImpactAdopted,
    });
    rerender(
      <AirWiseContext.Provider value={emptyActionsStore}>
        <MemoryRouter>
          <ImpactPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

    // All adopted -> 100%
    const fullStore = createStore({
      adoptedImpactIds: initialImpactActions.map((a) => a.id),
      toggleImpactAdopted,
    });
    rerender(
      <AirWiseContext.Provider value={fullStore}>
        <MemoryRouter>
          <ImpactPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

    // Category filter & switch toggle
    fireEvent.click(screen.getByRole('button', { name: 'Travel choices' }));
    expect(screen.getByText('Bike → Bus')).toBeInTheDocument();
    expect(screen.queryByText('Dry sweeping → Wet mopping')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('switch', { name: 'Toggle Bike → Bus' }));
    expect(toggleImpactAdopted).toHaveBeenCalledWith('imp-bike-bus');
  });
});

describe('DailyPlanPage loading, empty, and member-personalized filtering', () => {
  it('handles loading and missing forecast states without fake certainty', () => {
    const loadingStore = createStore({
      isLoadingConditions: true,
      airQuality: null,
      dailyTimeline: [],
    });
    const { rerender } = render(
      <AirWiseContext.Provider value={loadingStore}>
        <MemoryRouter>
          <DailyPlanPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );
    expect(screen.getByText(/Loading daily forecast timeline for Delhi/i)).toBeInTheDocument();
    expect(screen.getByText(/Calculating/i)).toBeInTheDocument();

    const emptyStore = createStore({
      isLoadingConditions: false,
      airQuality: null,
      dailyTimeline: [],
    });
    rerender(
      <AirWiseContext.Provider value={emptyStore}>
        <MemoryRouter>
          <DailyPlanPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );
    expect(screen.getByText(/Daily forecast timeline is currently unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Forecast updating/i)).toBeInTheDocument();
  });

  it('filters timeline slots by family member context and expands rationale details', () => {
    const timeline = createStore().airQuality.dailyTimeline;
    const store = createStore({
      dailyTimeline: timeline,
      familyMembers: [
        { id: 'fam-worker', name: 'Ravi', age: 34, commute: 'Bike', outdoorActivity: 'Running', category: 'commute' },
        { id: 'fam-home', name: 'Meera', age: 29, commute: 'None', outdoorActivity: '', category: 'home' },
      ],
    });

    render(
      <AirWiseContext.Provider value={store}>
        <MemoryRouter>
          <DailyPlanPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );

    expect(screen.getByText('Keep outdoor exposure low.')).toBeInTheDocument();
    expect(screen.getByText('Brief outdoor window')).toBeInTheDocument();

    // Filter to home-only member (Meera) -> only slot-midday-window matches 'home'
    fireEvent.click(screen.getByRole('button', { name: 'Meera' }));
    expect(screen.queryByText('Keep outdoor exposure low.')).not.toBeInTheDocument();
    expect(screen.getByText('Brief outdoor window')).toBeInTheDocument();

    // Expand why/impact drawer
    const expandBtn = screen.getByRole('button', { name: /See what’s happening & why/i });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(expandBtn);
    expect(expandBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Midday sun increases atmospheric mixing/i)).toBeInTheDocument();
  });
});

describe('CommunityPage local reports validation, XSS safety, and device-local notice', () => {
  it('validates empty submissions, submits valid reports safely, and discloses device-local storage', () => {
    const addCommunityReport = vi.fn();
    const store = createStore({ addCommunityReport });

    const { container } = render(
      <AirWiseContext.Provider value={store}>
        <MemoryRouter>
          <CommunityPage />
        </MemoryRouter>
      </AirWiseContext.Provider>
    );

    expect(screen.getByText(/stored locally on this device/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /submit local report/i }));
    fireEvent.click(screen.getByRole('button', { name: /post report/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/landmark\/street name and description/i);
    expect(addCommunityReport).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/street or landmark/i), {
      target: { value: '<script>alert(1)</script> Ring Road' },
    });
    fireEvent.change(screen.getByLabelText(/what are you noticing/i), {
      target: { value: 'Heavy diesel smoke near intersection' },
    });
    fireEvent.click(screen.getByRole('button', { name: /post report/i }));

    expect(addCommunityReport).toHaveBeenCalledWith(
      expect.objectContaining({
        locationDetail: '<script>alert(1)</script> Ring Road',
        note: 'Heavy diesel smoke near intersection',
      })
    );
    expect(container.querySelector('script')).toBeNull();
  });
});

describe('LocationModal failure communication & ChatMarkdown XSS/URL security', () => {
  it('displays geolocation/search failure alert while keeping manual search usable', () => {
    const onSearchSubmit = vi.fn((e) => e.preventDefault());
    render(
      <LocationModal
        isOpen={true}
        onClose={vi.fn()}
        cityQuery="Delhi"
        onCityQueryChange={vi.fn()}
        onSearchSubmit={onSearchSubmit}
        onUseBrowserLocation={vi.fn()}
        onPickLocation={vi.fn()}
        searchingCity={false}
        geolocating={false}
        searchError="Location permission denied. Search manually below."
        cityResults={[]}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Location permission denied');
    const searchBtn = screen.getByRole('button', { name: /^search$/i });
    expect(searchBtn).not.toBeDisabled();
    fireEvent.click(searchBtn);
    expect(onSearchSubmit).toHaveBeenCalledTimes(1);
  });

  it('neutralizes XSS HTML tags and malicious javascript:/data:/vbscript: links in ChatMarkdown', () => {
    const maliciousMarkdown = [
      '### Safety Tip',
      'Check <img src=x onerror=alert(1)> and <script>alert(2)</script>',
      '- [Evil JS](javascript:alert(1))',
      '- [Evil Data](data:text/html,<script>alert(1)</script>)',
      '- [Evil VB](vbscript:msgbox(1))',
      '- [Safe EPA](https://www.airnow.gov)',
    ].join('\n');

    const { container } = render(<ChatMarkdown content={maliciousMarkdown} />);

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();

    const links = container.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', 'https://www.airnow.gov');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');

    // Malicious link labels remain plain non-clickable text
    expect(screen.getByText('Evil JS')).toBeInTheDocument();
    expect(screen.getByText('Evil Data')).toBeInTheDocument();
    expect(screen.getByText('Evil VB')).toBeInTheDocument();
  });
});
