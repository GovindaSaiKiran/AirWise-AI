import { DAILY_TIME_SLOTS } from './timelineSlots.js';

/**
 * Deterministic environmental parsing, US-EPA AQI math, and dynamic timeline computation.
 */

/**
 * Validates raw latitude/longitude inputs and returns numeric coordinates or null.
 * @param {unknown} rawLat
 * @param {unknown} rawLon
 * @returns {{ lat: number, lon: number } | null}
 */
export function parseCoordinates(rawLat, rawLon) {
  if ([rawLat, rawLon].some((v) => v == null || v === '')) return null;
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/**
 * Converts fine particulate concentration (ug/m^3) to standard US EPA AQI score.
 * @param {number} pm25
 * @returns {number}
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
 * @param {number} aqi
 * @returns {{ status: string, summary: string }}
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

/**
 * Finds the 3-hour daytime window with lowest forecast hourly US AQI.
 * @param {string[]} hourlyTimes
 * @param {Array<number | null>} hourlyAqi
 * @returns {object | null}
 */
export function computeBestWindow(hourlyTimes, hourlyAqi) {
  if (!Array.isArray(hourlyTimes) || !Array.isArray(hourlyAqi) || hourlyAqi.length < 18) {
    return null;
  }

  let bestStart = null;
  let bestAvg = Infinity;

  for (let h = 9; h <= 15; h++) {
    const slice = hourlyAqi.slice(h, h + 3).filter((v) => typeof v === 'number' && Number.isFinite(v));
    if (slice.length === 3) {
      const avg = slice.reduce((a, b) => a + b, 0) / 3;
      if (avg < bestAvg) {
        bestAvg = avg;
        bestStart = h;
      }
    }
  }

  if (bestStart === null) {
    return null;
  }

  const roundedAvg = Math.round(bestAvg);
  return {
    timeRange: formatHourRange(bestStart),
    headline:
      roundedAvg <= 50
        ? `Cleanest outdoor window today (avg ~${roundedAvg} US AQI).`
        : `Relatively better air quality during this window (avg ~${roundedAvg} US AQI).`,
    why: 'Forecast hourly particulates dip lowest during these hours as daytime warming improves air mixing.',
    suggestedUses:
      roundedAvg <= 100
        ? ['Outdoor walks & exercise', 'Errands', 'Natural cross-ventilation']
        : ['Quick errands', 'Short senior walk', 'Brief cross-ventilation'],
  };
}

function formatWindContext(windSpeed) {
  if (typeof windSpeed !== 'number') return 'Dispersion reflects local forecast mixing.';
  return windSpeed <= 8
    ? `Light surface wind (${windSpeed} km/h) slows horizontal dispersion.`
    : `Steady breeze (${windSpeed} km/h) aids surface air movement.`;
}

function buildMiddayAction(isMidday) {
  return isMidday
    ? 'Great window for outdoor exercise, walking, and opening windows for fresh air.'
    : 'Proceed with regular outdoor walks, cycling, or airing rooms comfortably.';
}

function describeModerateSlot(slot, avg, windContext, bestRange) {
  const isMidday = slot.id === 'slot-midday-window';
  if (avg <= 100) {
    return {
      level: isMidday ? 'better' : 'moderate',
      badgeLabel: isMidday ? 'Good window' : 'Moderate',
      headline: isMidday
        ? 'Favorable daytime window for outdoor plans.'
        : 'General outdoor plans are okay; sensitive groups should pace exertion.',
      whatIsHappening: `Particulate levels are moderate (~${avg} US AQI). ${windContext}`,
      whatToDo: slot.moderateAction,
      why: 'Moderate pollution primarily affects asthma-prone individuals or prolonged heavy roadside exertion.',
      impact: 'Balances normal routines with lower roadside dust inhalation.',
    };
  }
  return {
    level: isMidday ? 'better' : 'moderate',
    badgeLabel: isMidday ? 'Better window' : 'Sensitive Groups',
    headline: isMidday
      ? `Relative daytime dip (~${avg} AQI) — best window for brief errands.`
      : 'Shorten heavy outdoor exercise and roadside travel.',
    whatIsHappening: `Elevated fine particulates (~${avg} US AQI) during this period. ${windContext}`,
    whatToDo: slot.elevatedAction(bestRange),
    why: 'Seniors, children, and cyclists inhale higher particle loads near congested streets.',
    impact: 'Reduces peak particulate exposure without halting essential schedules.',
  };
}

function describeSlotGuidance(slot, avg, bestRange, windSpeed) {
  const windContext = formatWindContext(windSpeed);
  if (avg === null) {
    return {
      level: 'moderate',
      badgeLabel: 'Forecast monitoring',
      headline: slot.fallbackHeadline,
      whatIsHappening: `Hourly forecast readings are temporarily unavailable. ${windContext}`,
      whatToDo: slot.moderateAction,
      why: 'Adjust outdoor duration based on visible haze and roadside traffic density.',
      impact: 'Helps keep household exposure predictable while telemetry updates.',
    };
  }
  if (avg <= 50) {
    return {
      level: 'better',
      badgeLabel: 'Clean air',
      headline: 'Normal outdoor routines and ventilation are comfortable.',
      whatIsHappening: `Forecast particulates stay low (~${avg} US AQI). ${windContext}`,
      whatToDo: buildMiddayAction(slot.id === 'slot-midday-window'),
      why: 'Low fine-particulate levels minimize respiratory strain even during active breathing.',
      impact: 'Supports healthy outdoor activity and natural indoor air exchange.',
    };
  }
  if (avg <= 150) return describeModerateSlot(slot, avg, windContext, bestRange);

  const isEveningRise = slot.id === 'slot-evening-rise';
  return {
    level: isEveningRise ? 'increasing' : 'high',
    badgeLabel: isEveningRise ? 'Increasing pollution' : 'High pollution',
    headline: isEveningRise
      ? 'Close street-facing windows as evening smog builds.'
      : 'Keep outdoor exposure low during heavy pollution.',
    whatIsHappening: `High particulate concentration (~${avg} US AQI) near breathing height. ${windContext}`,
    whatToDo: slot.highAction(bestRange),
    why: 'Vigorous breathing outdoors or unsealed windows rapidly elevates indoor and lung PM2.5.',
    impact: 'Protects vulnerable family members and preserves calmer indoor air.',
  };
}

/**
 * Generates an hour-by-hour guidance timeline from hourly AQI forecasts and wind speed.
 * @param {Array<number | null>} hourlyAqi
 * @param {string | null} bestRange
 * @param {number | null} [windSpeed]
 * @returns {object[]}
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
