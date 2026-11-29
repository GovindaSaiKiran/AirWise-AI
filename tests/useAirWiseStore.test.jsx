import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AirWiseProvider } from '../src/hooks/AirWiseProvider';
import { useAirWiseStore } from '../src/hooks/useAirWiseStore';
import { useLocationSearch } from '../src/hooks/useLocationSearch';
import { useEnvironmentFeed } from '../src/hooks/useEnvironmentFeed';
import { usePersistedState } from '../src/hooks/usePersistedState';
import { getConditions } from '../src/services/airQualityService';
import { getCommunityZones } from '../src/services/communityService';
import { generateFamilyPlan, sendMessage as sendAiMessage } from '../src/services/aiService';
import {
  getBrowserCoordinates,
  reverseGeocodeCoordinates,
  searchLocations,
} from '../src/services/locationService';

vi.mock('../src/services/airQualityService', () => {
  const aq = {
    aqi: 142,
    aqiScale: 'US AQI (Live telemetry)',
    category: 'Sensitive Groups',
    summary: 'Elevated particulates.',
    mainPollutant: 'PM2.5',
    pm25: 52,
    pm10: 78,
    timestamp: 'Updated just now',
    sourceNote: 'Live feed',
    dispersionNote: 'Light wind.',
    bestWindow: { timeRange: '12:00 PM – 3:00 PM', headline: 'Better window', suggestedUses: [] },
    dailyTimeline: [],
  };
  const wx = {
    temperature: 22,
    humidity: 55,
    windSpeed: 9,
    timestamp: 'Updated just now',
  };
  return {
    getConditions: vi.fn(async () => ({ airQuality: aq, weather: wx })),
    getAirQuality: vi.fn(async () => aq),
  };
});

vi.mock('../src/services/weatherService', () => ({
  getWeather: vi.fn(async () => ({
    temperature: 22,
    humidity: 55,
    windSpeed: 9,
    timestamp: 'Updated just now',
  })),
}));

vi.mock('../src/services/communityService', () => ({
  getCommunityZones: vi.fn(async () => []),
}));

vi.mock('../src/services/aiService', () => ({
  getAiStatus: vi.fn(async () => true),
  generateFamilyPlan: vi.fn(async ({ familyMembers }) => ({
    recommendations: familyMembers.map((m) => ({
      id: m.id,
      category: 'commute',
      recommendation: `Personalized plan for ${m.name}`,
      why: 'Based on live PM2.5.',
      impactNote: 'Reduces roadside exposure.',
    })),
  })),
  sendMessage: vi.fn(async ({ message }) => ({
    message: `Advice for: ${message}`,
    timestamp: '2026-11-28T05:00:00Z',
  })),
}));

vi.mock('../src/services/locationService', () => ({
  searchLocations: vi.fn(async () => []),
  reverseGeocodeCoordinates: vi.fn(async () => ({ city: 'Bengaluru', region: 'Karnataka, India' })),
  getBrowserCoordinates: vi.fn(async () => ({ latitude: 12.9716, longitude: 77.5946 })),
}));

function wrapper({ children }) {
  return <AirWiseProvider>{children}</AirWiseProvider>;
}

describe('useAirWiseStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('throws a clear error when useAirWiseStore is called outside AirWiseProvider', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAirWiseStore())).toThrow(
      'useAirWiseStore must be used inside AirWiseProvider'
    );
    expect(errSpy).toHaveBeenCalled();
  });

  it('starts with empty family members and community reports (no mock seed data)', async () => {
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });

    await waitFor(() => expect(result.current.isLoadingConditions).toBe(false));
    expect(result.current.familyMembers).toEqual([]);
    expect(result.current.communityReports).toEqual([]);
    expect(result.current.airQuality?.aqi).toBe(142);
  });

  it('adds, trims/normalizes, edits, toggles adoption, and removes family members', async () => {
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(result.current.airQuality).not.toBeNull());

    act(() => {
      result.current.saveFamilyMember({
        name: '  Asha  ',
        age: '64',
        occupation: '  Retired teacher ',
        commute: 'Walk',
        outdoorActivity: ' Morning walk ',
        preferences: ' Sensitive to dust ',
      });
    });

    await waitFor(() => {
      expect(result.current.familyMembers).toHaveLength(1);
      expect(result.current.familyMembers[0].name).toBe('Asha');
      expect(result.current.familyMembers[0].age).toBe(64);
      expect(result.current.familyMembers[0].recommendation).toBe('Personalized plan for Asha');
    });

    const memberId = result.current.familyMembers[0].id;

    act(() => {
      result.current.toggleFamilyAdopted(memberId);
    });
    expect(result.current.familyMembers[0].adopted).toBe(true);

    act(() => {
      result.current.saveFamilyMember({
        id: memberId,
        name: '  Asha Devi  ',
        age: '65',
        commute: 'None',
      });
    });
    await waitFor(() => {
      expect(result.current.familyMembers[0].name).toBe('Asha Devi');
      expect(result.current.familyMembers[0].age).toBe(65);
      expect(result.current.familyMembers[0].recommendation).toBe('Personalized plan for Asha Devi');
    });

    act(() => {
      result.current.removeFamilyMember(memberId);
    });
    expect(result.current.familyMembers).toEqual([]);
  });

  it('handles location switches, hack/impact untoggles, community report re-confirmation, and notifications', async () => {
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(result.current.isLoadingConditions).toBe(false));

    act(() => {
      result.current.selectLocation({
        city: 'Delhi',
        region: 'Delhi, India',
        latitude: 28.6139,
        longitude: 77.209,
      });
      result.current.toggleHackApplied('hack-windows');
      result.current.toggleImpactAdopted('imp-car-metro');
      result.current.addCommunityReport({
        typeId: 'smoke',
        zoneName: 'Central Delhi',
        locationDetail: 'Ring Road Junction',
        note: 'Visible diesel exhaust haze near signal',
      });
    });

    await waitFor(() => expect(result.current.currentLocation.city).toBe('Delhi'));
    expect(result.current.appliedHackIds).toContain('hack-windows');
    expect(result.current.adoptedImpactIds).toContain('imp-car-metro');
    expect(result.current.communityReports).toHaveLength(1);

    // Untoggle hacks & impact swaps
    act(() => {
      result.current.toggleHackApplied('hack-windows');
      result.current.toggleImpactAdopted('imp-car-metro');
    });
    expect(result.current.appliedHackIds).not.toContain('hack-windows');
    expect(result.current.adoptedImpactIds).not.toContain('imp-car-metro');

    const reportId = result.current.communityReports[0].id;
    act(() => {
      result.current.toggleConfirmReport(reportId);
      result.current.markAllNotificationsRead();
    });

    expect(result.current.communityReports[0].confirmations).toBe(0);
    expect(result.current.communityReports[0].confirmedByMe).toBe(false);
    expect(result.current.notifications.every((n) => !n.unread)).toBe(true);

    // Re-confirming increments back to 1
    act(() => {
      result.current.toggleConfirmReport(reportId);
    });
    expect(result.current.communityReports[0].confirmations).toBe(1);
    expect(result.current.communityReports[0].confirmedByMe).toBe(true);

    await act(async () => {
      await result.current.refreshConditions();
    });
    expect(result.current.airQuality?.aqi).toBe(142);
  });

  it('handles assistant chat messages, error retries, and clearing', async () => {
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(result.current.isLoadingConditions).toBe(false));

    await act(async () => {
      await result.current.sendAssistantMessage('Should I open windows?');
    });
    expect(result.current.assistantMessages).toHaveLength(2);
    expect(result.current.assistantMessages[1].content).toContain('Should I open windows?');

    vi.mocked(sendAiMessage).mockRejectedValueOnce(new Error('Upstream timeout'));
    await act(async () => {
      await result.current.sendAssistantMessage('What about tonight?');
    });
    expect(result.current.assistantMessages.at(-1).isError).toBe(true);

    vi.mocked(sendAiMessage).mockResolvedValueOnce({
      message: 'Keep windows closed tonight.',
      timestamp: '2026-11-28T05:00:00Z',
    });
    await act(async () => {
      await result.current.sendAssistantMessage('What about tonight?', { isRetry: true });
    });
    expect(result.current.assistantMessages.at(-1).content).toBe('Keep windows closed tonight.');

    act(() => {
      result.current.clearAssistantMessages();
    });
    expect(result.current.assistantMessages).toEqual([]);
  });

  it('surfaces conditionsError and zonesError without setting fake values when feeds fail', async () => {
    vi.mocked(getConditions).mockRejectedValueOnce(new Error('Sensor outage'));
    vi.mocked(getCommunityZones).mockRejectedValueOnce(new Error('Zones feed offline'));
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });

    await waitFor(() => expect(result.current.isLoadingConditions).toBe(false));
    await waitFor(() => expect(result.current.isLoadingZones).toBe(false));
    expect(result.current.conditionsError).toBe('Sensor outage');
    expect(result.current.airQuality).toBeNull();
    expect(result.current.zonesError).toBe('Zones feed offline');
    expect(result.current.communityZones).toEqual([]);
  });

  it('skips initial fetch cleanly when location coordinates are absent in useEnvironmentFeed', () => {
    const { result } = renderHook(() => useEnvironmentFeed({ city: 'Unknown' }));
    expect(result.current.airQuality).toBeNull();
    expect(getConditions).not.toHaveBeenCalled();
  });

  it('transitions unmatched/empty recommendations out of pending and marks error on AI failure', async () => {
    vi.mocked(generateFamilyPlan).mockResolvedValueOnce({ recommendations: [] });
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(result.current.airQuality).not.toBeNull());

    act(() => {
      result.current.saveFamilyMember({
        name: 'Vikram',
        age: '40',
        commute: 'Bike',
      });
    });

    await waitFor(() => {
      expect(result.current.familyMembers[0].planStatus).toBe('error');
    });

    vi.mocked(generateFamilyPlan).mockRejectedValueOnce(new Error('AI temporarily unreachable'));
    act(() => {
      result.current.saveFamilyMember({
        id: result.current.familyMembers[0].id,
        name: 'Vikram Updated',
        age: '41',
        commute: 'Metro',
      });
    });

    await waitFor(() => {
      expect(result.current.planError).toBe('Unable to update personalized recommendations right now.');
      expect(result.current.familyMembers[0].planStatus).toBe('error');
    });
  });

  it('recovers safely from corrupted storage and handles setItem QuotaExceededError', async () => {
    localStorage.setItem('airwise_family_members', '{broken-json');
    localStorage.setItem('airwise_community_reports', JSON.stringify({ notAnArray: true }));
    localStorage.setItem('airwise_applied_hacks', 'null');
    localStorage.setItem('airwise_current_location', JSON.stringify({ city: 'Bad', latitude: 'nan' }));

    const firstMount = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(firstMount.result.current.isLoadingConditions).toBe(false));

    expect(firstMount.result.current.familyMembers).toEqual([]);
    expect(firstMount.result.current.communityReports).toEqual([]);
    expect(firstMount.result.current.appliedHackIds).toEqual([]);
    expect(firstMount.result.current.currentLocation.city).toBe('Hyderabad');

    act(() => {
      firstMount.result.current.addCommunityReport({
        typeId: 'dust',
        zoneName: 'Central',
        locationDetail: 'Station Road',
        note: 'Construction dust plume',
      });
      firstMount.result.current.toggleImpactAdopted('imp-bike-bus');
    });

    firstMount.unmount();

    const secondMount = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(secondMount.result.current.isLoadingConditions).toBe(false));
    expect(secondMount.result.current.communityReports).toHaveLength(1);
    expect(secondMount.result.current.communityReports[0].locationDetail).toBe('Station Road');
    expect(secondMount.result.current.adoptedImpactIds).toContain('imp-bike-bus');

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('test_bad_arr', JSON.stringify([123]));
    const { result: badArr } = renderHook(() => usePersistedState('test_bad_arr', []));
    expect(badArr.current[0]).toEqual([]);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result: persisted } = renderHook(() => usePersistedState('test_key', []));
    act(() => {
      persisted.current[1](['a']);
    });
    expect(warnSpy).toHaveBeenCalledWith(
      'Unable to persist state to storage:',
      'test_key',
      'QuotaExceededError'
    );
  });
});

describe('useLocationSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('debounces searches >= 3 chars, ignores < 3 chars, and reports empty-result or network errors', async () => {
    vi.useFakeTimers();
    vi.mocked(searchLocations).mockResolvedValueOnce([
      { id: 'del', city: 'Delhi', region: 'Delhi, India', formatted: 'Delhi, India', latitude: 28.61, longitude: 77.2 },
    ]);

    const selectLocation = vi.fn();
    const onClose = vi.fn();
    const { result } = renderHook(() => useLocationSearch({ isOpen: true, selectLocation, onClose }));

    act(() => {
      result.current.setCityQuery('de');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(searchLocations).not.toHaveBeenCalled();

    act(() => {
      result.current.setCityQuery('delhi');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });
    expect(searchLocations).toHaveBeenCalledWith('delhi', expect.any(AbortSignal));
    expect(result.current.cityResults).toHaveLength(1);

    // Empty search results sets clear user error
    vi.mocked(searchLocations).mockResolvedValueOnce([]);
    act(() => {
      result.current.setCityQuery('nowherecity');
    });
    await act(async () => {
      await result.current.handleCitySearch({ preventDefault: vi.fn() });
    });
    expect(result.current.searchError).toMatch(/No locations found matching "nowherecity"/i);

    // Non-AbortError rejection surfaces error message
    vi.mocked(searchLocations).mockRejectedValueOnce(new Error('Geocoder down'));
    await act(async () => {
      await result.current.handleCitySearch();
    });
    expect(result.current.searchError).toBe('Geocoder down');

    // AbortError does not display stale error message
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    vi.mocked(searchLocations).mockRejectedValueOnce(abortErr);
    act(() => {
      result.current.setCityQuery('mumbai');
    });
    await act(async () => {
      await result.current.handleCitySearch();
    });
    expect(result.current.searchError).toBe('');

    // Picking a location notifies parent and resets state
    act(() => {
      result.current.handlePickLocation({ city: 'Delhi', latitude: 28.61, longitude: 77.2 });
    });
    expect(selectLocation).toHaveBeenCalledWith({ city: 'Delhi', latitude: 28.61, longitude: 77.2 });
    expect(onClose).toHaveBeenCalled();
    expect(result.current.cityQuery).toBe('');
    expect(result.current.cityResults).toEqual([]);
  });

  it('aborts in-flight searches when modal closes and handles GPS success, reverse fallback, and GPS error', async () => {
    const selectLocation = vi.fn();
    const onClose = vi.fn();
    let capturedSignal = null;
    vi.mocked(searchLocations).mockImplementation((_q, signal) => {
      capturedSignal = signal;
      return new Promise(() => {});
    });

    const { result, rerender } = renderHook(
      ({ isOpen }) => useLocationSearch({ isOpen, selectLocation, onClose }),
      { initialProps: { isOpen: true } }
    );

    act(() => {
      result.current.setCityQuery('pune');
    });
    act(() => {
      result.current.handleCitySearch();
    });
    expect(capturedSignal.aborted).toBe(false);

    rerender({ isOpen: false });
    await waitFor(() => expect(capturedSignal.aborted).toBe(true));

    // GPS success with reverse geocode resolution
    vi.mocked(getBrowserCoordinates).mockResolvedValueOnce({ latitude: 12.9716, longitude: 77.5946 });
    vi.mocked(reverseGeocodeCoordinates).mockResolvedValueOnce({
      city: 'Bengaluru',
      region: 'Karnataka, India',
    });
    await act(async () => {
      await result.current.handleBrowserLocation();
    });
    expect(selectLocation).toHaveBeenCalledWith({
      city: 'Bengaluru',
      region: 'Karnataka, India',
      latitude: 12.9716,
      longitude: 77.5946,
    });
    expect(onClose).toHaveBeenCalled();

    // GPS success with reverse geocode failure falls back to Current Location
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(getBrowserCoordinates).mockResolvedValueOnce({ latitude: 19.076, longitude: 72.877 });
    vi.mocked(reverseGeocodeCoordinates).mockRejectedValueOnce(new Error('Reverse unavailable'));
    await act(async () => {
      await result.current.handleBrowserLocation();
    });
    expect(selectLocation).toHaveBeenCalledWith({
      city: 'Current Location',
      region: 'Detected via GPS',
      latitude: 19.076,
      longitude: 72.877,
    });

    // GPS coordinate error sets searchError without crashing
    vi.mocked(getBrowserCoordinates).mockRejectedValueOnce(new Error('GPS permission denied'));
    await act(async () => {
      await result.current.handleBrowserLocation();
    });
    expect(result.current.searchError).toBe('GPS permission denied');
    expect(result.current.geolocating).toBe(false);
  });
});
