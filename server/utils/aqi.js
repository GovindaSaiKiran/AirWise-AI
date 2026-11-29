import { DAILY_TIME_SLOTS, describeSlotGuidance } from './timelineSlots.js';

/**
 * Deterministic environmental parsing, US-EPA AQI math, and dynamic timeline computation.
 * @module server/utils/aqi
 */

function parseCoordValue(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

/**
 * Validates raw latitude/longitude inputs, rejecting whitespace, booleans, arrays, NaN, and Infinity.
 * @param {unknown} rawLat - Raw latitude input.
 * @param {unknown} rawLon - Raw longitude input.
 * @returns {{ lat: number, lon: number } | null} Validated WGS84 coordinates or null.
 */
export function parseCoordinates(rawLat, rawLon) {
  const lat = parseCoordValue(rawLat);
  const lon = parseCoordValue(rawLon);
  if (lat === null || lon === null) return null;
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/**
 * Converts fine particulate concentration (ug/m^3) to standard US EPA AQI score.
 * @param {number} pm25 - Fine particulate concentration in ug/m^3.
 * @returns {number} Integer US AQI score capped at 500.
 */
export function pm25ToUsAqi(pm25) {
  const c = Math.max(0, Number(pm25) || 0);
  const breakpoints = [
    [0.0, 12.0, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 500.4, 301, 500],
  ];
  for (const [cLow, cHigh, iLow, iHigh] of breakpoints) {
    if (c <= cHigh) {
      return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (c - cLow) + iLow);
    }
  }
  return 500;
}

/**
 * Maps numeric US AQI into human-readable health status and guidance summary.
 * @param {number} aqi - Numeric US AQI score.
 * @returns {{ status: string, summary: string }} Classification label and plain-language advice.
 */
export function classifyAqi(aqi) {
  if (aqi <= 50) {
    return {
      status: 'Good',
      summary: 'Air quality is clean today. Outdoor routines and ventilation are comfortable.',
    };
  }
  if (aqi <= 100) {
    return {
      status: 'Moderate',
      summary: 'Acceptable air quality, though unusually sensitive individuals should pace heavy outdoor exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      status: 'Sensitive Groups',
      summary: 'Elevated particulates. Seniors, children, and cyclists should shorten peak roadside exposure.',
    };
  }
  if (aqi <= 200) {
    return {
      status: 'Unhealthy',
      summary: 'Higher pollution today. Adjust outdoor activities and reduce unnecessary exposure.',
    };
  }
  return {
    status: 'Very Unhealthy',
    summary: 'Severe air pollution levels. Keep windows sealed and move exercise and errands indoors.',
  };
}

function formatHourRange(startHour) {
  const fmt = (h) => {
    const normalized = ((h % 24) + 24) % 24;
    const period = normalized >= 12 ? 'PM' : 'AM';
    const hour12 = normalized % 12 === 0 ? 12 : normalized % 12;
    return `${hour12}:00 ${period}`;
  };
  return `${fmt(startHour)} – ${fmt(startHour + 3)}`;
}

function parseIsoHour(timeStr, fallbackIndex) {
  const match = typeof timeStr === 'string' ? /T(\d{2}):/.exec(timeStr) : null;
  return match ? Number(match[1]) : fallbackIndex % 24;
}

function parseIsoDayKey(timeStr) {
  const match = typeof timeStr === 'string' ? /^(\d{4}-\d{2}-\d{2})/.exec(timeStr) : null;
  return match ? match[1] : null;
}

function isUpcomingWindow(startTime, refMs) {
  const startMs = typeof startTime === 'string' && startTime ? Date.parse(startTime) : NaN;
  return Number.isFinite(startMs) && startMs + 90 * 60_000 >= refMs;
}

function collectDaytimeCandidates(hourlyTimes, hourlyAqi, refMs) {
  const limit = Math.min(hourlyTimes.length, hourlyAqi.length) - 2;
  const all = [];
  const upcoming = [];

  for (let i = 0; i < limit; i++) {
    const hour = parseIsoHour(hourlyTimes[i], i);
    if (hour < 9 || hour > 15) continue;

    const slice = hourlyAqi.slice(i, i + 3).filter((v) => typeof v === 'number' && Number.isFinite(v));
    if (slice.length !== 3) continue;

    const avg = slice.reduce((a, b) => a + b, 0) / 3;
    const candidate = { hour, avg, dayKey: parseIsoDayKey(hourlyTimes[i]) };
    all.push(candidate);
    if (isUpcomingWindow(hourlyTimes[i], refMs)) {
      upcoming.push(candidate);
    }
  }

  return upcoming.length > 0 ? upcoming : all;
}

function pickBestCandidate(candidates) {
  let best = null;
  for (const item of candidates) {
    if (!best || item.avg < best.avg) {
      best = item;
    }
  }
  return best;
}

function buildBestWindowHeadline(roundedAvg, isTomorrow) {
  const horizon = isTomorrow ? 'tomorrow' : 'today';
  if (roundedAvg <= 50) {
    return `Cleanest outdoor window ${horizon} (avg ~${roundedAvg} US AQI).`;
  }
  const daySuffix = isTomorrow ? 'tomorrow ' : '';
  return `Relatively better air quality ${daySuffix}during this window (avg ~${roundedAvg} US AQI).`;
}

function resolveReferenceMs(referenceTime) {
  const parsed = typeof referenceTime === 'string' ? Date.parse(referenceTime) : NaN;
  return Number.isFinite(parsed) ? parsed : Date.now();
}

/**
 * Finds the lowest-AQI 3-hour daytime window from hourly forecasts, prioritizing upcoming hours
 * while falling back to the day's best daytime window when all provided timestamps are historical.
 * @param {string[]} hourlyTimes - ISO timestamp strings aligned with `hourlyAqi`.
 * @param {Array<number | null>} hourlyAqi - Hourly US AQI forecast values.
 * @param {string | null} [referenceTime=null] - Optional local ISO timestamp for current city time.
 * @returns {object | null} Best window summary object or null when insufficient data exists.
 */
export function computeBestWindow(hourlyTimes, hourlyAqi, referenceTime = null) {
  if (!Array.isArray(hourlyTimes) || !Array.isArray(hourlyAqi) || hourlyAqi.length < 18) {
    return null;
  }

  const candidates = collectDaytimeCandidates(hourlyTimes, hourlyAqi, resolveReferenceMs(referenceTime));
  const best = pickBestCandidate(candidates);
  if (!best) return null;

  const refDayKey = parseIsoDayKey(referenceTime);
  const isTomorrow = Boolean(best.dayKey && refDayKey && best.dayKey > refDayKey);
  const roundedAvg = Math.round(best.avg);

  return {
    timeRange: formatHourRange(best.hour),
    headline: buildBestWindowHeadline(roundedAvg, isTomorrow),
    why: 'Forecast hourly particulates dip lowest during these hours as daytime warming improves air mixing.',
    suggestedUses:
      roundedAvg <= 100
        ? ['Outdoor walks & exercise', 'Errands', 'Natural cross-ventilation']
        : ['Quick errands', 'Short senior walk', 'Brief cross-ventilation'],
  };
}

/**
 * Generates an hour-by-hour guidance timeline from hourly AQI forecasts and wind speed.
 * @param {Array<number | null>} hourlyAqi - Hourly US AQI values indexed from local midnight.
 * @param {string | null} bestRange - Recommended optimal window string to reference in elevated slots.
 * @param {number | null} [windSpeed=null] - Surface wind speed in km/h.
 * @returns {object[]} Five structured daily time-slot guidance entries.
 */
export function buildDailyTimeline(hourlyAqi, bestRange, windSpeed = null) {
  return DAILY_TIME_SLOTS.map((slot) => {
    const vals = slot.hours
      .map((h) => (Array.isArray(hourlyAqi) ? hourlyAqi[h] : null))
      .filter((v) => typeof v === 'number' && Number.isFinite(v));
    const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    const guidance = describeSlotGuidance(slot, avg, bestRange, windSpeed);

    return {
      id: slot.id,
      timeRange: slot.timeRange,
      level: guidance.level,
      badgeLabel: guidance.badgeLabel,
      aqiEstimate: avg !== null ? `~${avg} US AQI (Live forecast)` : 'Hourly reading unavailable',
      headline: guidance.headline,
      whatIsHappening: guidance.whatIsHappening,
      whatToDo: guidance.whatToDo,
      why: guidance.why,
      impact: guidance.impact,
      relevantCategories: slot.relevantCategories,
      audienceTags: slot.audienceTags,
    };
  });
}
