import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AirWiseProvider } from '../src/hooks/AirWiseProvider';
import { useAirWiseStore } from '../src/hooks/useAirWiseStore';
import { getConditions } from '../src/services/airQualityService';
import { generateFamilyPlan, sendMessage as sendAiMessage } from '../src/services/aiService';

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

function wrapper({ children }) {
  return <AirWiseProvider>{children}</AirWiseProvider>;
}

describe('useAirWiseStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('starts with empty family members and community reports (no mock seed data)', async () => {
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });

    await waitFor(() => expect(result.current.isLoadingConditions).toBe(false));
    expect(result.current.familyMembers).toEqual([]);
    expect(result.current.communityReports).toEqual([]);
    expect(result.current.airQuality?.aqi).toBe(142);
  });

  it('adds, edits, toggles adoption, and removes family members', async () => {
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(result.current.airQuality).not.toBeNull());

    await act(async () => {
      await result.current.saveFamilyMember({
        name: 'Asha',
        age: '64',
        occupation: 'Retired teacher',
        commute: 'Walk',
        outdoorActivity: 'Morning walk',
        preferences: 'Sensitive to dust',
      });
    });

    await waitFor(() => {
      expect(result.current.familyMembers).toHaveLength(1);
      expect(result.current.familyMembers[0].recommendation).toBe('Personalized plan for Asha');
    });

    const memberId = result.current.familyMembers[0].id;

    act(() => {
      result.current.toggleFamilyAdopted(memberId);
    });
    expect(result.current.familyMembers[0].adopted).toBe(true);

    await act(async () => {
      await result.current.saveFamilyMember({
        id: memberId,
        name: 'Asha Devi',
        age: '65',
        commute: 'None',
      });
    });
    await waitFor(() => {
      expect(result.current.familyMembers[0].name).toBe('Asha Devi');
      expect(result.current.familyMembers[0].recommendation).toBe('Personalized plan for Asha Devi');
    });

    act(() => {
      result.current.removeFamilyMember(memberId);
    });
    expect(result.current.familyMembers).toEqual([]);
  });

  it('handles location switches, hack/impact toggles, community reports, and notifications', async () => {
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

    const reportId = result.current.communityReports[0].id;
    act(() => {
      result.current.toggleConfirmReport(reportId);
      result.current.markAllNotificationsRead();
    });

    expect(result.current.communityReports[0].confirmations).toBe(0);
    expect(result.current.notifications.every((n) => !n.unread)).toBe(true);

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

  it('surfaces conditionsError without setting fake AQI when fetch fails', async () => {
    vi.mocked(getConditions).mockRejectedValueOnce(new Error('Sensor outage'));
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });

    await waitFor(() => expect(result.current.isLoadingConditions).toBe(false));
    expect(result.current.conditionsError).toBe('Sensor outage');
    expect(result.current.airQuality).toBeNull();
  });

  it('sets planError and marks family member planStatus as error without infinite retry loops on AI failure', async () => {
    vi.mocked(generateFamilyPlan).mockRejectedValueOnce(new Error('AI temporarily unreachable'));
    const { result } = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(result.current.airQuality).not.toBeNull());

    await act(async () => {
      await result.current.saveFamilyMember({
        name: 'Vikram',
        age: '40',
        commute: 'Bike',
      });
    });

    await waitFor(() => {
      expect(result.current.planError).toBe('Unable to update personalized recommendations right now.');
      expect(result.current.familyMembers[0].planStatus).toBe('error');
    });
    expect(generateFamilyPlan).toHaveBeenCalledTimes(1);
  });

  it('recovers safely from corrupted or malformed localStorage data and persists across reloads', async () => {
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

    // Remount simulates browser reload and verifies persistence
    const secondMount = renderHook(() => useAirWiseStore(), { wrapper });
    await waitFor(() => expect(secondMount.result.current.isLoadingConditions).toBe(false));
    expect(secondMount.result.current.communityReports).toHaveLength(1);
    expect(secondMount.result.current.communityReports[0].locationDetail).toBe('Station Road');
    expect(secondMount.result.current.adoptedImpactIds).toContain('imp-bike-bus');
  });
});
