import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatMainPollutant,
  getAqiBarPercentage,
  getAqiMeta,
  getTimelineToneMeta,
} from '../src/utils/aqiHelpers';
import { buildAirWiseContext } from '../src/utils/aiContextBuilder';
import { createUniqueId } from '../src/utils/idGenerator';
import { getAvatarPalette, getMemberInitial } from '../src/data/family';

describe('aqiHelpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('maps US AQI ranges to accurate status labels, tones, and defaults', () => {
    expect(getAqiMeta(0)).toMatchObject({ label: 'Good', tone: 'good' });
    expect(getAqiMeta(50)).toMatchObject({ label: 'Good', tone: 'good' });
    expect(getAqiMeta(51)).toMatchObject({ label: 'Moderate', tone: 'moderate' });
    expect(getAqiMeta(100)).toMatchObject({ label: 'Moderate', tone: 'moderate' });
    expect(getAqiMeta(101)).toMatchObject({ label: 'Sensitive Groups', tone: 'elevated' });
    expect(getAqiMeta(150)).toMatchObject({ label: 'Sensitive Groups', tone: 'elevated' });
    expect(getAqiMeta(175)).toMatchObject({ label: 'Unhealthy', tone: 'unhealthy' });
    expect(getAqiMeta(200)).toMatchObject({ label: 'Unhealthy', tone: 'unhealthy' });
    expect(getAqiMeta(250)).toMatchObject({ label: 'Very Unhealthy', tone: 'severe' });
  });

  it('clamps AQI bar percentage cleanly between 0 and 100', () => {
    expect(getAqiBarPercentage(-10)).toBe(0);
    expect(getAqiBarPercentage(0)).toBe(0);
    expect(getAqiBarPercentage(150)).toBe(50);
    expect(getAqiBarPercentage(300)).toBe(100);
    expect(getAqiBarPercentage(500)).toBe(100);
  });

  it('returns distinct timeline tone metadata for each level including fallback', () => {
    expect(getTimelineToneMeta('high').dotColor).toBe('#DC2626');
    expect(getTimelineToneMeta('better').dotColor).toBe('#15803D');
    expect(getTimelineToneMeta('increasing').dotColor).toBe('#EA580C');
    expect(getTimelineToneMeta('moderate').dotColor).toBe('#D97706');
    expect(getTimelineToneMeta('unexpected').tone).toBe('moderate');
  });

  it('formats mainPollutant accurately including zero pm25 and missing telemetry', () => {
    expect(formatMainPollutant({ mainPollutant: 'PM10', pm25: 18 })).toBe('PM10');
    expect(formatMainPollutant({ pm25: 0 })).toBe('PM2.5');
    expect(formatMainPollutant({ pm25: 42 })).toBe('PM2.5');
    expect(formatMainPollutant({ pm25: null })).toBe('N/A');
    expect(formatMainPollutant(null)).toBe('N/A');
  });

  it('builds structured AirWise AI context with optional environmental and family sections', () => {
    const minimal = buildAirWiseContext({
      currentLocation: { city: 'Delhi', latitude: 28.6139, longitude: 77.209 },
      airQuality: null,
      weather: null,
      familyMembers: [],
    });
    expect(minimal.location.name).toBe('Delhi');
    expect(minimal.airQuality).toBeUndefined();
    expect(minimal.weather).toBeUndefined();
    expect(minimal.family).toBeUndefined();

    const full = buildAirWiseContext({
      currentLocation: { city: 'Delhi', region: 'Delhi, India', latitude: 28.6139, longitude: 77.209 },
      airQuality: {
        aqi: 180,
        aqiScale: 'US AQI',
        category: 'Unhealthy',
        mainPollutant: 'PM2.5',
        pm25: 72,
        pm10: 110,
        bestWindow: { timeRange: '1:00 PM – 4:00 PM' },
        timestamp: 'Just now',
      },
      weather: { temperature: 22, humidity: 54, windSpeed: 8, timestamp: 'Just now' },
      familyMembers: [
        { name: 'Asha', age: 64, occupation: 'Retired', commute: 'None', outdoorActivity: '', preferences: '' },
      ],
    });
    expect(full.airQuality.bestWindow).toBe('1:00 PM – 4:00 PM');
    expect(full.weather.windSpeed).toBe(8);
    expect(full.family).toHaveLength(1);
    expect(full.family[0].outdoorActivity).toBeUndefined();
  });

  it('generates collision-safe IDs with and without crypto.randomUUID and avatar helpers', () => {
    const first = createUniqueId('fam');
    const second = createUniqueId('fam');
    expect(first).toMatch(/^fam-/);
    expect(second).not.toBe(first);

    vi.stubGlobal('crypto', {});
    const fallbackA = createUniqueId('rep');
    const fallbackB = createUniqueId('rep');
    expect(fallbackA).toMatch(/^rep-\d+-\d+$/);
    expect(fallbackB).not.toBe(fallbackA);

    expect(getAvatarPalette(0)).toHaveProperty('avatarBg');
    expect(getAvatarPalette(7)).toEqual(getAvatarPalette(2));
    expect(getMemberInitial('asha')).toBe('A');
    expect(getMemberInitial('')).toBe('?');
  });
});
