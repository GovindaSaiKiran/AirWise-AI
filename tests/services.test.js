import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, requestJson } from '../src/services/api';
import { getAirQuality, getConditions } from '../src/services/airQualityService';
import { getWeather } from '../src/services/weatherService';
import { getCommunityZones } from '../src/services/communityService';
import {
  getBrowserCoordinates,
  reverseGeocodeCoordinates,
  searchLocations,
} from '../src/services/locationService';
import { generateFamilyPlan, getAiStatus, sendMessage } from '../src/services/aiService';

describe('Frontend Service Adapters', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('encodes exact user query and passes AbortSignal in searchLocations', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 'del-1',
            city: 'Delhi',
            region: 'Delhi, India',
            formatted: 'Delhi, India',
            lat: 28.6139,
            lon: 77.209,
            result_type: 'city',
          },
          {
            city: 'Noida',
            region: 'UP, India',
            formatted: 'Noida, India',
            lat: 28.5355,
            lon: 77.391,
            result_type: 'city',
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const controller = new AbortController();
    const results = await searchLocations('delhi', controller.signal);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][0]).toBe('/api/geocode?q=delhi');
    const passedSignal = mockFetch.mock.calls[0][1].signal;
    expect(passedSignal.aborted).toBe(false);
    controller.abort();
    expect(passedSignal.aborted).toBe(true);
    expect(results[0].city).toBe('Delhi');
    expect(results[0].latitude).toBe(28.6139);
    expect(results[1].id).toBe('28.5355-77.391');
  });

  it('returns empty array for blank/null location queries and handles empty geocode results', async () => {
    const mockFetch = vi.fn(async (url) => {
      if (String(url).includes('reverse')) {
        return { ok: true, json: async () => ({ city: 'Mumbai', region: 'Maharashtra, India' }) };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', mockFetch);

    expect(await searchLocations('   ')).toEqual([]);
    expect(await searchLocations(null)).toEqual([]);
    expect(mockFetch).not.toHaveBeenCalled();

    expect(await searchLocations('nowhere')).toEqual([]);

    const rev = await reverseGeocodeCoordinates(19.076, 72.8777);
    expect(rev.city).toBe('Mumbai');
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/reverse-geocode?lat=19.076&lon=72.8777',
      expect.any(Object)
    );
  });

  it('resolves and rejects browser geolocation cleanly including default error text', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (ok) => ok({ coords: { latitude: 12.97, longitude: 77.59 } }),
      },
    });
    await expect(getBrowserCoordinates()).resolves.toEqual({ latitude: 12.97, longitude: 77.59 });

    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (_ok, fail) => fail({ message: 'Permission denied' }),
      },
    });
    await expect(getBrowserCoordinates()).rejects.toThrow('Permission denied');

    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (_ok, fail) => fail({}),
      },
    });
    await expect(getBrowserCoordinates()).rejects.toThrow('Location permission denied');

    vi.stubGlobal('navigator', {});
    await expect(getBrowserCoordinates()).rejects.toThrow(/not supported/i);
  });

  it('validates coordinates and throws ApiError on failure in airQuality, weather, and community services', async () => {
    await expect(getAirQuality(null, 77.2)).rejects.toThrow(/required/i);
    await expect(getWeather(28.6, null)).rejects.toThrow(/required/i);
    await expect(getCommunityZones(null, null)).rejects.toThrow(/required/i);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => ({ error: 'Environmental telemetry offline' }),
      })
    );

    await expect(getAirQuality(28.6139, 77.209)).rejects.toBeInstanceOf(ApiError);
    await expect(getAirQuality(28.6139, 77.209)).rejects.toThrow('Environmental telemetry offline');
  });

  it('normalizes weather, air quality, and community zones from live and sparse payloads', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        if (String(url).includes('/api/community-zones')) {
          return {
            ok: true,
            json: async () => ({
              zones: [{ id: 'z1', name: 'School zone', aqi: 130 }],
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            aqi: 155,
            status: 'Unhealthy',
            summary: 'High dust.',
            mainPollutant: 'PM2.5',
            pm25: 62,
            pm10: 95,
            temperature: 24,
            humidity: 52,
            windSpeed: 11,
            updatedText: 'Updated just now',
          }),
        };
      })
    );

    const combined = await getConditions(28.6139, 77.209);
    expect(combined.airQuality.aqi).toBe(155);
    expect(combined.airQuality.aqiScale).toBe('US AQI (Live telemetry)');
    expect(combined.airQuality.dailyTimeline).toEqual([]);
    expect(combined.weather.temperature).toBe(24);

    const aq = await getAirQuality(28.6139, 77.209);
    expect(aq.aqi).toBe(155);
    expect(aq.category).toBe('Unhealthy');

    const weather = await getWeather(28.6139, 77.209);
    expect(weather).toEqual({
      temperature: 24,
      humidity: 52,
      windSpeed: 11,
      timestamp: 'Updated just now',
    });

    const zones = await getCommunityZones(28.6139, 77.209);
    expect(zones).toHaveLength(1);
    expect(zones[0].name).toBe('School zone');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })
    );
    expect(await getCommunityZones(28.6139, 77.209)).toEqual([]);
  });

  it('handles AI chat, family plan generation, status, and error cases cleanly', async () => {
    await expect(sendMessage({ message: '   ' })).rejects.toThrow(/cannot be empty/i);
    expect(await generateFamilyPlan({ context: {}, familyMembers: [] })).toEqual({
      recommendations: [],
    });
    expect(await generateFamilyPlan({ context: {}, familyMembers: null })).toEqual({
      recommendations: [],
    });

    const mockFetch = vi.fn(async (url) => {
      if (String(url).includes('/api/ai/status')) {
        return { ok: true, json: async () => ({ available: true }) };
      }
      if (String(url).includes('/api/family-plan')) {
        return { ok: true, json: async () => ({ recommendations: [{ id: 'f1', category: 'home' }] }) };
      }
      return {
        ok: true,
        json: async () => ({
          message: 'Avoid outdoor running until midday when dispersion improves.',
          timestamp: '2026-11-28T05:00:00Z',
        }),
      };
    });
    vi.stubGlobal('fetch', mockFetch);

    expect(await getAiStatus()).toBe(true);
    const plan = await generateFamilyPlan({
      context: { location: { name: 'Delhi' } },
      familyMembers: [{ id: 'f1', name: 'Asha' }],
    });
    expect(plan.recommendations).toHaveLength(1);

    const res = await sendMessage({ message: 'Can I jog at 7 AM?' });
    expect(res.message).toContain('midday');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    expect(await getAiStatus()).toBe(false);
  });

  it('handles non-JSON errors, timeoutMs <= 0, pre-aborted signals, and timeouts in requestJson', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => {
          throw new Error('Unexpected token <');
        },
      })
    );

    await expect(requestJson('/api/health')).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      message: 'API request failed with status 503',
    });

    // timeoutMs <= 0 passes external signal without internal timeout controller
    const noTimeoutFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal('fetch', noTimeoutFetch);
    const externalCtrl = new AbortController();
    expect(await requestJson('/api/health', { timeoutMs: 0, signal: externalCtrl.signal })).toEqual({
      ok: true,
    });
    expect(noTimeoutFetch.mock.calls[0][1].signal).toBe(externalCtrl.signal);

    // Pre-aborted external signal preserves user AbortError instead of converting to 408
    const abortedCtrl = new AbortController();
    abortedCtrl.abort(new DOMException('Caller cancelled', 'AbortError'));
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => Promise.reject(init.signal.reason))
    );
    await expect(requestJson('/api/health', { signal: abortedCtrl.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });

    // Request timeout produces 408 ApiError
    vi.stubGlobal(
      'fetch',
      vi.fn((_url, init) => {
        return new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            reject(init.signal.reason || new DOMException('Aborted', 'TimeoutError'));
          });
        });
      })
    );

    await expect(requestJson('/api/health', { timeoutMs: 15 })).rejects.toMatchObject({
      name: 'ApiError',
      status: 408,
    });
  });
});
