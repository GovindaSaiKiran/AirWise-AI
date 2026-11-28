/**
 * Declarative daily time-slot guidance templates indexed by exposure tier.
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
