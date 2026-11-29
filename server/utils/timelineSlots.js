/**
 * Declarative daily time-slot guidance templates and tier-based slot formatting.
 * @module server/utils/timelineSlots
 */

/**
 * Ordered list of five daily activity windows with tier-specific recommendations and tags.
 * @type {Array<{
 *   id: string,
 *   timeRange: string,
 *   hours: number[],
 *   fallbackHeadline: string,
 *   moderateAction: string,
 *   elevatedAction: (range: string | null) => string,
 *   highAction: (range: string | null) => string,
 *   relevantCategories: string[],
 *   audienceTags: string[]
 * }>}
 */
export const DAILY_TIME_SLOTS = [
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

/**
 * Resolves exposure tier, badge, and guidance copy for a single daily timeline slot.
 * @param {object} slot - Slot template entry from `DAILY_TIME_SLOTS`.
 * @param {number | null} avg - Mean hourly US AQI for the slot, or null if unavailable.
 * @param {string | null} bestRange - Optimal daytime window range string.
 * @param {number | null} windSpeed - Surface wind speed in km/h.
 * @returns {object} Guidance metadata fields for the slot.
 */
export function describeSlotGuidance(slot, avg, bestRange, windSpeed) {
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
