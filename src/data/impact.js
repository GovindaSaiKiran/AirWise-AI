/**
 * Household Impact Comparisons
 * Qualitative environmental and health metrics evaluated on real-world travel and indoor choices.
 */

/**
 * Default household commute swap preview displayed on the Home dashboard.
 * @type {{ routine: object, alternative: object, outcomes: string[], disclaimer: string }}
 */
export const homeImpactComparison = {
  routine: {
    label: 'Standard routine',
    mode: 'Bike',
    detail: '8 km commute',
    iconKey: 'bike',
  },
  alternative: {
    label: 'Cleaner choice',
    mode: 'Public transport',
    detail: '8 km commute',
    iconKey: 'bus',
  },
  outcomes: [
    'Lower transit emissions',
    'Significantly lower roadside exposure',
  ],
  disclaimer: 'Based on replacing open-road solo travel with high-capacity transit.',
};

/**
 * Filterable category labels for the Household Impact page.
 * @type {string[]}
 */
export const impactCategories = [
  'All',
  'Travel choices',
  'Energy choices',
  'Indoor choices',
  'Daily habits',
];

/**
 * Catalog of qualitative lower-emission and lower-exposure household routine swaps.
 * @type {Array<{ id: string, category: string, fromLabel: string, toLabel: string, title: string, description: string, badges: string[], whyItMatters: string }>}
 */
export const initialImpactActions = [
  {
    id: 'imp-bike-bus',
    category: 'Travel choices',
    fromLabel: 'Bike (8 km commute)',
    toLabel: 'Bus / Public transport',
    title: 'Bike → Bus',
    description:
      'Swapping an open two-wheeler commute for an enclosed public bus on elevated PM2.5 mornings.',
    badges: ['Lower emissions', 'Reduced exposure'],
    whyItMatters:
      'Enclosed transit shields commuters from direct tailpipe exhaust while removing a single-occupancy vehicle.',
  },
  {
    id: 'imp-car-metro',
    category: 'Travel choices',
    fromLabel: 'Solo car',
    toLabel: 'Metro',
    title: 'Solo car → Metro',
    description:
      'Taking electric metro rail instead of driving alone through congested corridors.',
    badges: ['Lower emissions', 'More sustainable choice'],
    whyItMatters:
      'Removes vehicles from congested streets, cutting stop-and-go idling emissions.',
  },
  {
    id: 'imp-trips-combine',
    category: 'Travel choices',
    fromLabel: 'Multiple trips',
    toLabel: 'Combined trip',
    title: 'Multiple trips → Combined trip',
    description:
      'Batching grocery, pharmacy, and errands into one midday 12–3 PM trip.',
    badges: ['Lower emissions', 'Lower-cost option'],
    whyItMatters:
      'Eliminates multiple engine cold-starts and cuts total time spent in street-level dust.',
  },
  {
    id: 'imp-sweep-mop',
    category: 'Indoor choices',
    fromLabel: 'Dry sweeping',
    toLabel: 'Wet mopping',
    title: 'Dry sweeping → Wet mopping',
    description:
      'Capturing settled soot on floors and window sills with a damp microfiber mop rather than sweeping.',
    badges: ['Reduced exposure', 'Lower-cost option'],
    whyItMatters:
      'Prevents settled fine particles from becoming airborne again indoors at zero extra cost.',
  },
  {
    id: 'imp-workout-indoor',
    category: 'Daily habits',
    fromLabel: 'Outdoor workout',
    toLabel: 'Indoor workout during poor AQI',
    title: 'Outdoor workout → Indoor workout',
    description:
      'Moving morning outdoor runs to a 25-minute indoor mobility and strength routine.',
    badges: ['Reduced exposure', 'Lower-cost option'],
    whyItMatters:
      'High respiratory exertion during morning smog increases particle intake; indoor workouts keep fitness on track safely.',
  },
  {
    id: 'imp-energy-daylight',
    category: 'Energy choices',
    fromLabel: 'Continuous closed HVAC',
    toLabel: 'Timed midday airing + targeted exhaust',
    title: 'Continuous HVAC → Timed ventilation',
    description:
      'Using natural midday airflow (12–3 PM) and running kitchen exhaust only while cooking.',
    badges: ['Lower-cost option', 'More sustainable choice'],
    whyItMatters:
      'Reduces household electricity demand while keeping indoor air fresher naturally.',
  },
];
