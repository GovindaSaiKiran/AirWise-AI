import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AqiOverviewCard } from '../src/components/AqiOverviewCard';
import { ChatMarkdown } from '../src/components/ChatMarkdown';
import { Modal } from '../src/components/Modal';
import { AiAssistantPanel } from '../src/components/AiAssistantPanel';
import { CommunityMap } from '../src/components/CommunityMap';
import { LocationModal } from '../src/components/LocationModal';
import { TopbarMenus } from '../src/components/TopbarMenus';
import { FamilyDirectoryCard } from '../src/components/FamilyDirectoryCard';
import { FamilyPlanCard } from '../src/components/FamilyPlanCard';
import { ConditionsCard } from '../src/components/ConditionsCard';
import { FamilyPage } from '../src/pages/FamilyPage';
import { DailyPlanPage } from '../src/pages/DailyPlanPage';
import { AirWiseContext } from '../src/hooks/airWiseContext';

const mapSpies = {
  invalidateSize: vi.fn(),
  fitBounds: vi.fn(),
  panTo: vi.fn(),
  domStopPropagation: vi.fn(),
  latestMapHandlers: null,
};

const mockMapInstance = {
  getContainer: () => document.createElement('div'),
  invalidateSize: mapSpies.invalidateSize,
  fitBounds: mapSpies.fitBounds,
  panTo: mapSpies.panTo,
};

vi.mock('leaflet', () => ({
  default: {
    latLngBounds: vi.fn((points) => ({ points })),
    DomEvent: {
      stopPropagation: (e) => mapSpies.domStopPropagation(e),
    },
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => (
    <div
      data-testid="leaflet-map-container"
      onClick={() => mapSpies.latestMapHandlers?.click?.({ latlng: { lat: 28.65, lng: 77.25 } })}
    >
      {children}
    </div>
  ),
  TileLayer: () => <div data-testid="leaflet-tile-layer" />,
  CircleMarker: ({ center, eventHandlers, children }) => (
    <div data-testid="leaflet-circle-marker" data-center={JSON.stringify(center)}>
      <button
        type="button"
        data-testid={`marker-btn-${center[0]}-${center[1]}`}
        onClick={(e) => {
          e.stopPropagation();
          eventHandlers?.click?.(e);
        }}
      >
        Marker {center[0]}
      </button>
      {children}
    </div>
  ),
  Tooltip: ({ children }) => <div data-testid="leaflet-tooltip">{children}</div>,
  Popup: ({ children }) => <div data-testid="leaflet-popup">{children}</div>,
  useMap: () => mockMapInstance,
  useMapEvents: (handlers) => {
    mapSpies.latestMapHandlers = handlers;
    return mockMapInstance;
  },
}));

function renderWithStore(ui, overrides = {}) {
  const value = {
    currentLocation: { city: 'Delhi', region: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
    airQuality: null,
    weather: null,
    isLoadingConditions: false,
    conditionsError: null,
    familyMembers: [],
    isGeneratingPlan: false,
    assistantMessages: [],
    isAssistantThinking: false,
    isAiAvailable: true,
    sendAssistantMessage: vi.fn(),
    clearAssistantMessages: vi.fn(),
    saveFamilyMember: vi.fn(),
    removeFamilyMember: vi.fn(),
    ...overrides,
  };
  return {
    ...render(<AirWiseContext.Provider value={value}>{ui}</AirWiseContext.Provider>),
    store: value,
  };
}

describe('AirWise UI Components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mapSpies.latestMapHandlers = null;
  });

  it('renders honest loading and error states in AqiOverviewCard and ConditionsCard', () => {
    const onRefresh = vi.fn();
    const { rerender } = render(
      <AqiOverviewCard
        airQuality={null}
        location={{ city: 'Delhi' }}
        isLoading={true}
        error={null}
        onRefresh={onRefresh}
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent(/Connecting to live monitoring stations/i);

    rerender(
      <AqiOverviewCard
        airQuality={null}
        location={{ city: 'Delhi' }}
        isLoading={false}
        error="Telemetry temporarily offline"
        onRefresh={onRefresh}
      />
    );

    expect(screen.getByText('Telemetry temporarily offline')).toBeInTheDocument();
    expect(screen.queryByText('168')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    const { rerender: rerenderCond } = render(
      <ConditionsCard weather={null} airQuality={null} isLoading={true} error={null} />
    );
    expect(screen.getByRole('status')).toHaveTextContent(/Loading live weather conditions/i);

    rerenderCond(
      <ConditionsCard
        weather={{ temperature: 24, windSpeed: 10, humidity: 50 }}
        airQuality={{ mainPollutant: 'PM10', dispersionNote: 'Steady 10 km/h wind.' }}
        isLoading={false}
        error={null}
      />
    );
    expect(screen.getByText('24°C')).toBeInTheDocument();
    expect(screen.getByText('PM10')).toBeInTheDocument();
    expect(screen.getByText('Steady 10 km/h wind.')).toBeInTheDocument();
  });

  it('parses headings, bold text, bullets, safe links, and malformed URLs in ChatMarkdown', () => {
    const { container, rerender } = render(<ChatMarkdown content="" />);
    expect(container.firstChild).toBeNull();

    rerender(
      <ChatMarkdown
        content={[
          '# Primary Advice',
          '## Sub Detail',
          'Remember **N95 fit** matters.',
          '* Check [Air Guide](https://example.com/guide)',
          '• Avoid [Bad Link](javascript:alert(1))',
          '- Ignore [Broken Url](http://[invalid-host)',
        ].join('\n')}
      />
    );

    expect(screen.getByRole('heading', { level: 3, name: 'Primary Advice' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'Sub Detail' })).toBeInTheDocument();
    expect(screen.getByText('N95 fit').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);

    const safeLink = screen.getByRole('link', { name: 'Air Guide' });
    expect(safeLink).toHaveAttribute('href', 'https://example.com/guide');
    expect(screen.queryByRole('link', { name: 'Bad Link' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Broken Url' })).not.toBeInTheDocument();
    expect(screen.getByText('Bad Link')).toBeInTheDocument();
    expect(screen.getByText('Broken Url')).toBeInTheDocument();
  });

  it('enforces Modal focus trap (Tab/Shift+Tab), autofocus, Escape stopPropagation, backdrop click, and focus restore', async () => {
    const user = userEvent.setup();
    const windowEscapeSpy = vi.fn();
    const onWindowKeyDown = (e) => {
      if (e.key === 'Escape') windowEscapeSpy(e);
    };
    window.addEventListener('keydown', onWindowKeyDown);

    function Harness({ useAutofocus = true }) {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open Dialog
          </button>
          <Modal isOpen={open} onClose={() => setOpen(false)} title="Select Location" subtitle="Pick a city">
            <button type="button" hidden>
              Hidden Button
            </button>
            <input aria-label="City field" data-autofocus={useAutofocus ? 'true' : undefined} />
            <button type="button">Apply City</button>
          </Modal>
        </div>
      );
    }

    const { unmount } = render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open Dialog' });
    trigger.focus();
    await user.click(trigger);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');

    const input = screen.getByLabelText('City field');
    await waitFor(() => expect(document.activeElement).toBe(input));

    const closeBtn = screen.getByRole('button', { name: 'Close modal' });
    const applyBtn = screen.getByRole('button', { name: 'Apply City' });

    // Forward Tab from last focusable wraps to first (Close modal), skipping hidden button
    applyBtn.focus();
    await user.tab();
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first focusable wraps to last (Apply City)
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(applyBtn);

    // Tab when focus lands on .modal-card itself redirects inside focusables
    const modalCard = dialog.querySelector('.modal-card');
    modalCard.focus();
    await user.tab();
    expect(document.activeElement).toBe(closeBtn);

    // Clicking inside modal card does NOT close; clicking backdrop closes and restores focus
    await user.click(modalCard);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);

    // Reopen and verify Escape closes without propagating to window listener
    await user.click(trigger);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('City field')));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(windowEscapeSpy).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);

    window.removeEventListener('keydown', onWindowKeyDown);
    unmount();

    // Without [data-autofocus], Modal focuses the first visible focusable element (Close modal)
    render(<Harness useAutofocus={false} />);
    await user.click(screen.getByRole('button', { name: 'Open Dialog' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close modal' }))
    );
  });

  it('keeps input focus stable across keystrokes even when parent passes inline onClose', () => {
    function ControlledSearchModal() {
      const [query, setQuery] = useState('');
      return (
        <Modal isOpen={true} onClose={() => {}} title="Select Location">
          <button type="button">GPS</button>
          <input
            aria-label="Search city"
            data-autofocus="true"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </Modal>
      );
    }

    render(<ControlledSearchModal />);
    const input = screen.getByLabelText('Search city');
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'd' } });
    fireEvent.change(input, { target: { value: 'de' } });
    fireEvent.change(input, { target: { value: 'delhi' } });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('delhi');
  });

  it('renders CommunityMap markers, Popup inspect action, Fit zones, map click, and ZoneInspectorPanel', async () => {
    const user = userEvent.setup();
    const onSelectZone = vi.fn();
    const onMapClick = vi.fn();
    const zones = [
      {
        id: 'zone-home',
        name: 'Your Area',
        subtitle: 'Connaught Place',
        lat: 28.6139,
        lon: 77.209,
        aqi: 175,
        status: 'Unhealthy',
        dominantFactor: 'Live PM2.5: 72 ug/m3',
        guidance: 'Limit outdoor exertion.',
      },
      {
        id: 'zone-north',
        name: 'North Sector',
        subtitle: 'Civil Lines',
        lat: 28.6589,
        lon: 77.219,
        aqi: 145,
        status: 'Sensitive Groups',
        dominantFactor: 'Roadside dust',
        guidance: 'Shorten roadside travel.',
      },
    ];
    const reports = [
      {
        id: 'rep-1',
        typeId: 'smoke',
        typeLabel: 'Smoke plume',
        locationDetail: 'Ring Road',
        latitude: 28.62,
        longitude: 77.21,
      },
      {
        id: 'rep-nocoord',
        typeId: 'dust',
        typeLabel: 'Construction dust',
        locationDetail: 'No coords',
      },
    ];

    const { rerender } = render(
      <CommunityMap
        currentLocation={{ city: 'Delhi', latitude: 28.6139, longitude: 77.209 }}
        communityZones={zones}
        communityReports={reports}
        selectedZone={zones[0]}
        isLoadingZones={false}
        onSelectZone={onSelectZone}
        onMapClick={onMapClick}
      />
    );

    // 2 zones + 1 valid report marker (skips rep-nocoord)
    expect(screen.getAllByTestId('leaflet-circle-marker')).toHaveLength(3);
    expect(screen.getByText(/Selected zone: Your Area, Connaught Place, AQI 175/i)).toBeInTheDocument();

    // Zone marker click and Popup Inspect button both call onSelectZone
    await user.click(screen.getByTestId('marker-btn-28.6589-77.219'));
    expect(onSelectZone).toHaveBeenCalledWith('zone-north');
    expect(mapSpies.domStopPropagation).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Inspect North Sector' }));
    expect(onSelectZone).toHaveBeenCalledWith('zone-north');

    // ZoneInspectorPanel selector buttons reflect aria-pressed and trigger selection
    const areaBtn = screen.getByRole('button', { name: /Your Area.*Connaught Place/i });
    expect(areaBtn).toHaveAttribute('aria-pressed', 'true');

    // Fit zones triggers fitBounds
    const fitCountBefore = mapSpies.fitBounds.mock.calls.length;
    await user.click(screen.getByRole('button', { name: /Fit all monitoring zones within map view/i }));
    expect(mapSpies.fitBounds.mock.calls.length).toBeGreaterThan(fitCountBefore);

    // Map click passes clicked coordinates to onMapClick
    fireEvent.click(screen.getByTestId('leaflet-map-container'));
    expect(onMapClick).toHaveBeenCalledWith({ lat: 28.65, lng: 77.25 });

    // Loading and empty ZoneInspectorPanel states
    rerender(
      <CommunityMap
        currentLocation={{ city: 'Delhi', latitude: 28.6139, longitude: 77.209 }}
        communityZones={[]}
        communityReports={[]}
        selectedZone={null}
        isLoadingZones={true}
        onSelectZone={onSelectZone}
        onMapClick={onMapClick}
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent(/Loading monitoring zones/i);

    rerender(
      <CommunityMap
        currentLocation={{ city: 'Delhi', latitude: 28.6139, longitude: 77.209 }}
        communityZones={[]}
        communityReports={[]}
        selectedZone={null}
        isLoadingZones={false}
        onSelectZone={onSelectZone}
        onMapClick={onMapClick}
      />
    );
    expect(screen.getByText(/No monitoring sectors found/i)).toBeInTheDocument();
  });

  it('supports GPS action, search disabling, query typing, and result picking in LocationModal', async () => {
    const user = userEvent.setup();
    const onCityQueryChange = vi.fn();
    const onUseBrowserLocation = vi.fn();
    const onPickLocation = vi.fn();
    const results = [
      { id: 'd1', city: 'Delhi', formatted: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
      { id: 'd2', city: 'Noida', formatted: 'Noida, UP, India', latitude: 28.5355, longitude: 77.391 },
    ];

    const { rerender } = render(
      <LocationModal
        isOpen={true}
        onClose={vi.fn()}
        cityQuery=""
        onCityQueryChange={onCityQueryChange}
        onSearchSubmit={vi.fn((e) => e.preventDefault())}
        onUseBrowserLocation={onUseBrowserLocation}
        onPickLocation={onPickLocation}
        searchingCity={false}
        geolocating={false}
        searchError=""
        cityResults={[]}
      />
    );

    expect(screen.getByRole('button', { name: /^search$/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Use current location \(GPS\)/i }));
    expect(onUseBrowserLocation).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText(/Search any city/i), { target: { value: 'delhi' } });
    expect(onCityQueryChange).toHaveBeenCalledWith('delhi');

    rerender(
      <LocationModal
        isOpen={true}
        onClose={vi.fn()}
        cityQuery="delhi"
        onCityQueryChange={onCityQueryChange}
        onSearchSubmit={vi.fn((e) => e.preventDefault())}
        onUseBrowserLocation={onUseBrowserLocation}
        onPickLocation={onPickLocation}
        searchingCity={false}
        geolocating={true}
        searchError=""
        cityResults={results}
      />
    );

    expect(screen.getByRole('button', { name: /Detecting current GPS location/i })).toBeDisabled();
    expect(screen.getByText('2 matching locations found.')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Matching locations' });
    expect(list.querySelectorAll('li')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: /Noida, UP, India/i }));
    expect(onPickLocation).toHaveBeenCalledWith(results[1]);
  });

  it('supports notifications dropdown and full keyboard arrow/Home/End/Escape navigation in TopbarMenus', async () => {
    const user = userEvent.setup();
    const onToggleNotif = vi.fn();
    const onToggleProfile = vi.fn();
    const onCloseAll = vi.fn();
    const onMarkAllRead = vi.fn();

    const baseProps = {
      notifications: [
        { id: 'n1', title: 'Switched location', message: 'Delhi active', time: 'Just now', unread: true },
      ],
      unreadCount: 1,
      notifOpen: true,
      profileOpen: false,
      onToggleNotif,
      onToggleProfile,
      onCloseAll,
      onMarkAllRead,
      currentLocation: { city: 'Delhi', region: 'Delhi, India' },
      familyCount: 2,
    };

    const { rerender } = render(
      <MemoryRouter>
        <TopbarMenus {...baseProps} />
      </MemoryRouter>
    );

    expect(screen.getByRole('region', { name: 'Alerts and updates' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark all read' }));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);

    // ArrowDown on closed household menu trigger opens menu
    const profileBtn = screen.getByRole('button', { name: 'Household profile menu' });
    profileBtn.focus();
    fireEvent.keyDown(profileBtn, { key: 'ArrowDown' });
    expect(onToggleProfile).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter>
        <TopbarMenus {...baseProps} notifOpen={false} profileOpen={true} />
      </MemoryRouter>
    );

    const familyItem = screen.getByRole('menuitem', { name: /Manage family \(2\)/i });
    const impactItem = screen.getByRole('menuitem', { name: /View household impact/i });
    expect(document.activeElement).toBe(familyItem);

    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(impactItem);

    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(familyItem);

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(impactItem);

    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(familyItem);

    await user.keyboard('{Escape}');
    expect(onCloseAll).toHaveBeenCalled();
    expect(document.activeElement).toBe(profileBtn);
  });

  it('handles edit/remove/generating state in FamilyDirectoryCard and expand/adopt in FamilyPlanCard', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onRemove = vi.fn();
    const onToggleAdopted = vi.fn();
    const member = {
      id: 'fam-1',
      name: 'Asha',
      age: 64,
      occupation: 'Retired teacher',
      commute: 'None',
      outdoorActivity: 'Morning walk',
      preferences: 'Dust sensitivity',
      category: 'senior',
      recommendation: 'Walk briefly around noon.',
      why: 'PM2.5 dips at midday.',
      impactNote: 'Lowers exposure.',
      adopted: false,
    };

    render(
      <>
        <FamilyDirectoryCard member={member} isGeneratingPlan={true} onEdit={onEdit} onRemove={onRemove} />
        <FamilyPlanCard member={member} onToggleAdopted={onToggleAdopted} />
      </>
    );

    expect(screen.getByText('Updating guidance…')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit Asha' }));
    expect(onEdit).toHaveBeenCalledWith(member);
    await user.click(screen.getByRole('button', { name: 'Remove Asha' }));
    expect(onRemove).toHaveBeenCalledWith('fam-1');

    const expandBtn = screen.getByRole('button', { name: /Why this helps/i });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(expandBtn);
    expect(expandBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/PM2\.5 dips at midday/i)).toBeInTheDocument();

    const adoptBtn = screen.getByRole('button', { name: /Mark planned/i });
    await user.click(adoptBtn);
    expect(onToggleAdopted).toHaveBeenCalledWith('fam-1');
  });

  it('renders AiAssistantPanel strictly branded as AirWise AI with zero LLM provider leaks', () => {
    const { container, store } = renderWithStore(<AiAssistantPanel isOpen={true} onClose={vi.fn()} />, {
      assistantMessages: [
        { id: 'u1', sender: 'user', content: 'Can I jog now?' },
        { id: 'a1', sender: 'ai', content: 'Wait until **12:00 PM** when dispersion improves.' },
      ],
    });

    expect(container.textContent).not.toMatch(/gemini|openai|groq|anthropic|qwen|claude/i);
    const input = screen.getByLabelText('Ask AirWise AI a question');
    fireEvent.change(input, { target: { value: 'What about evening walk?' } });
    fireEvent.submit(input.closest('form'));
    expect(store.sendAssistantMessage).toHaveBeenCalledWith('What about evening walk?');
  });

  it('renders FamilyPage safely when airQuality is still loading and validates required name', () => {
    renderWithStore(<FamilyPage />, { airQuality: null });
    expect(screen.getByText(/Delhi · Loading live AQI/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /add family member/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /save & generate guidance/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/please enter a name/i);
  });

  it('renders AiAssistantPanel error retry flow and suggestion quick-ask buttons', () => {
    const { store } = renderWithStore(<AiAssistantPanel isOpen={true} onClose={vi.fn()} />, {
      assistantMessages: [
        {
          id: 'err-1',
          sender: 'ai',
          isError: true,
          retryText: 'Should I open windows?',
          content: "I couldn't reach AirWise AI right now.",
        },
      ],
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/Assistant unavailable/i);
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(store.sendAssistantMessage).toHaveBeenCalledWith('Should I open windows?', {
      isRetry: true,
    });
  });

  it('filters DailyPlanPage timeline dynamically for user-added family members', () => {
    renderWithStore(<DailyPlanPage />, {
      airQuality: {
        bestWindow: { timeRange: '12:00 PM – 3:00 PM', why: 'Midday solar mixing.' },
      },
      familyMembers: [
        {
          id: 'fam-asha',
          name: 'Asha',
          age: 64,
          commute: 'None',
          outdoorActivity: '',
          category: 'senior',
        },
      ],
      dailyTimeline: [
        {
          id: 'slot-commute',
          timeRange: '9:00 AM–12:00 PM',
          level: 'moderate',
          badgeLabel: 'Moderate',
          headline: 'Transit guidance',
          whatToDo: 'Take metro',
          relevantCategories: ['commute'],
          audienceTags: ['Commuters'],
        },
        {
          id: 'slot-senior',
          timeRange: '12:00–3:00 PM',
          level: 'better',
          badgeLabel: 'Better window',
          headline: 'Short senior walk',
          whatToDo: 'Walk briefly around noon',
          relevantCategories: ['senior', 'home'],
          audienceTags: ['Seniors'],
        },
      ],
    });

    expect(screen.getByText('Transit guidance')).toBeInTheDocument();
    expect(screen.getByText('Short senior walk')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Asha' }));
    expect(screen.queryByText('Transit guidance')).not.toBeInTheDocument();
    expect(screen.getByText('Short senior walk')).toBeInTheDocument();
  });

  it('displays planError banner with Retry button on FamilyPage when plan generation fails', () => {
    const refreshAiFamilyPlan = vi.fn();
    renderWithStore(<FamilyPage />, {
      airQuality: { aqi: 185 },
      planError: 'Unable to update personalized recommendations right now.',
      refreshAiFamilyPlan,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/unable to update personalized/i);
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(refreshAiFamilyPlan).toHaveBeenCalledTimes(1);
  });
});
