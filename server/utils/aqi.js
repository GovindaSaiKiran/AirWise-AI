/**
 * Deterministic environmental parsing, US-EPA AQI math, and dynamic timeline computation.
 */

export function parseCoordinates(rawLat, rawLon) {
  if (rawLat === undefined || rawLon === undefined || rawLat === '' || rawLon === '') {
    return null;
  }
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return null;
  }
  return { lat, lon };
}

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

function describeSlotGuidance(slot, avg, bestRange, windSpeed) {
  const calmWind = typeof windSpeed === 'number' && windSpeed <= 8;
  const windContext = calmWind
    ? `Light surface wind (${windSpeed} km/h) slows horizontal dispersion.`
    : typeof windSpeed === 'number'
      ? `Steady breeze (${windSpeed} km/h) aids surface air movement.`
      : 'Dispersion reflects local forecast mixing.';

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
      whatToDo:
        slot.id === 'slot-midday-window'
          ? 'Great window for outdoor exercise, walking, and opening windows for fresh air.'
          : 'Proceed with regular outdoor walks, cycling, or airing rooms comfortably.',
      why: 'Low fine-particulate levels minimize respiratory strain even during active breathing.',
      impact: 'Supports healthy outdoor activity and natural indoor air exchange.',
    };
  }

  if (avg <= 100) {
    return {
      level: slot.id === 'slot-midday-window' ? 'better' : 'moderate',
      badgeLabel: slot.id === 'slot-midday-window' ? 'Good window' : 'Moderate',
      headline:
        slot.id === 'slot-midday-window'
          ? 'Favorable daytime window for outdoor plans.'
          : 'General outdoor plans are okay; sensitive groups should pace exertion.',
      whatIsHappening: `Particulate levels are moderate (~${avg} US AQI). ${windContext}`,
      whatToDo: slot.moderateAction,
      why: 'Moderate pollution primarily affects asthma-prone individuals or prolonged heavy roadside exertion.',
      impact: 'Balances normal routines with lower roadside dust inhalation.',
    };
  }

  if (avg <= 150) {
    return {
      level: slot.id === 'slot-midday-window' ? 'better' : 'moderate',
      badgeLabel: slot.id === 'slot-midday-window' ? 'Better window' : 'Sensitive Groups',
      headline:
        slot.id === 'slot-midday-window'
          ? `Relative daytime dip (~${avg} AQI) — best window for brief errands.`
          : 'Shorten heavy outdoor exercise and roadside travel.',
      whatIsHappening: `Elevated fine particulates (~${avg} US AQI) during this period. ${windContext}`,
      whatToDo: slot.elevatedAction(bestRange),
      why: 'Seniors, children, and cyclists inhale higher particle loads near congested streets.',
      impact: 'Reduces peak particulate exposure without halting essential schedules.',
    };
  }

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

export function buildDailyTimeline(hourlyAqi, bestRange, windSpeed = null) {
  const slots = [
    {
      id: 'slot-morning-peak',
      timeRange: '6:00–9:00 AM',
      hours: [6, 7, 8],
      fallbackHeadline: 'Check live morning conditions before intense exercise.',
      moderateAction: 'Favor parks or quieter side streets away from dense morning traffic.',
      elevatedAction: (range) =>
        `Move intense runs indoors or defer to ${range || 'midday'}; choose enclosed transit for commutes.`,
      highAction: (range) =>
        `Shift morning workouts indoors, keep road-facing windows closed, and defer outdoor errands to ${range || 'midday'}.`,
      relevantCategories: ['commute', 'fitness', 'senior'],
      audienceTags: ['Commuters', 'Outdoor exercise', 'Seniors'],
    },
    {
      id: 'slot-late-morning',
      timeRange: '9:00 AM–12:00 PM',
      hours: [9, 10, 11],
      fallbackHeadline: 'Plan essential travel along lower-traffic corridors.',
      moderateAction: 'Combine nearby errands and prefer metro or bus transit over busy intersections.',
      elevatedAction: () =>
        'Batch essential errands into one trip and favor enclosed transit over open two-wheelers.',
      highAction: () =>
        'Keep outdoor transit brief, choose enclosed public transport, and wear a snug mask near traffic.',
      relevantCategories: ['commute', 'home'],
      audienceTags: ['Commuters', 'Errands'],
    },
    {
      id: 'slot-midday-window',
      timeRange: '12:00–3:00 PM',
      hours: [12, 13, 14],
      fallbackHeadline: 'Midday often brings the strongest vertical mixing.',
      moderateAction:
        'Good hours for outdoor walks, errands, and refreshing indoor air with cross-ventilation.',
      elevatedAction: (range) =>
        `Target this midday dip (${range || '12:00–3:00 PM'}) for necessary walks and brief 15-minute airing.`,
      highAction: (range) =>
        `Keep windows mostly closed except a brief check during the relative dip (${range || '12:00–3:00 PM'}); limit outdoor time.`,
      relevantCategories: ['home', 'fitness', 'senior'],
      audienceTags: ['Seniors', 'Ventilation', 'Outdoor activity'],
    },
    {
      id: 'slot-afternoon-transition',
      timeRange: '3:00–6:00 PM',
      hours: [15, 16, 17],
      fallbackHeadline: 'Wrap up outdoor tasks before evening traffic builds.',
      moderateAction: 'Finish outdoor play early and turn on kitchen exhaust while preparing dinner.',
      elevatedAction: () =>
        'Complete outdoor errands before dusk and run kitchen exhaust during dinner prep.',
      highAction: () =>
        'Avoid peak evening roadside errands, run kitchen exhaust while cooking, and damp-wipe entryways.',
      relevantCategories: ['commute', 'home'],
      audienceTags: ['Home cooking', 'Afternoon commuters'],
    },
    {
      id: 'slot-evening-rise',
      timeRange: '6:00–9:00 PM',
      hours: [18, 19, 20],
      fallbackHeadline: 'Monitor evening inversion conditions indoors.',
      moderateAction: 'Keep evening windows cracked away from roads or closed near heavy traffic.',
      elevatedAction: () =>
        'Close exterior street-facing windows and shift evening walks indoors or to calmer rooms.',
      highAction: () =>
        'Seal road-facing windows, avoid outdoor exertion, and prep bedrooms with damp dusting before sleep.',
      relevantCategories: ['home', 'senior', 'fitness'],
      audienceTags: ['All household', 'Nighttime air'],
    },
  ];

  return slots.map((slot) => {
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
