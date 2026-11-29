/**
 * Indoor Air Quality Hacks Library
 * Science-backed, low-cost household practices for urban smog days.
 */

/**
 * Filterable category labels for the Indoor Air Quality Hacks catalog.
 * @type {string[]}
 */
export const hackCategories = [
  'All',
  'Ventilation',
  'Cooking',
  'Cleaning',
  'Bedroom',
  'Living room',
  'Children',
  'Low-cost solutions',
];

/**
 * Static library of low-cost indoor air quality management habits.
 * @type {Array<{ id: string, title: string, shortExplanation: string, category: string, secondaryCategories: string[], costLabel: string, costTier: string, iconKey: string, featuredOnHome: boolean, whyItHelps: string, actionSteps: string[] }>}
 */
export const initialIndoorHacks = [
  {
    id: 'hack-windows',
    title: 'Keep windows closed during peak pollution',
    shortExplanation:
      'Seal road-facing windows during 6–9 AM and 6–9 PM; air rooms briefly between 12–3 PM.',
    category: 'Ventilation',
    secondaryCategories: ['Low-cost solutions', 'Living room'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'window',
    featuredOnHome: true,
    whyItHelps:
      'Morning and evening surface cooling traps heavy traffic particulates outside; timed midday airing refreshes oxygen when dispersion is best.',
    actionSteps: [
      'Latch road-facing windows before 6:00 PM.',
      'Open courtyard or back-side windows for 15 minutes around 1:00 PM.',
      'Place a rolled towel or draft stopper along wide door bottom gaps.',
    ],
  },
  {
    id: 'hack-exhaust',
    title: 'Use kitchen exhaust while cooking',
    shortExplanation:
      'Run the chimney or exhaust fan from stove ignition until 10 minutes after cooking.',
    category: 'Cooking',
    secondaryCategories: ['Ventilation', 'Low-cost solutions'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'cooking',
    featuredOnHome: true,
    whyItHelps:
      'High-heat cooking releases ultrafine particles and steam that linger indoors when windows are kept closed.',
    actionSteps: [
      'Switch on the exhaust fan before lighting the stove.',
      'Use lids on simmering pots to reduce aerosol release.',
      'Keep the kitchen door partially closed while venting.',
    ],
  },
  {
    id: 'hack-wet-mop',
    title: 'Prefer wet mopping over dry sweeping',
    shortExplanation:
      'Use a damp microfiber mop or cloth instead of a dry broom to capture settled dust.',
    category: 'Cleaning',
    secondaryCategories: ['Low-cost solutions', 'Living room'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'mop',
    featuredOnHome: true,
    whyItHelps:
      'Traps settled soot and fine particulates on contact instead of kicking them up into breathing zones.',
    actionSteps: [
      'Dampen mop pads with plain water.',
      'Wipe entryway mats and window sills where street soot settles.',
      'Avoid aerosol sprays and harsh air fresheners on smog days.',
    ],
  },
  {
    id: 'hack-indoor-air',
    title: 'Improve indoor air management',
    shortExplanation:
      'Leave outdoor footwear at the door, wipe pet paws, and create one low-dust quiet room.',
    category: 'Living room',
    secondaryCategories: ['Low-cost solutions', 'Ventilation'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'leaf',
    featuredOnHome: true,
    whyItHelps:
      'Stopping tracked-in street dust at the entrance prevents fine particulates from spreading to sofas and bedrooms.',
    actionSteps: [
      'Keep a dedicated shoe tray right at the entrance.',
      'Designate one inner bedroom with minimal soft clutter for sensitive family members.',
      'Change outer commute jackets before relaxing on shared upholstery.',
    ],
  },
  {
    id: 'hack-bedroom-sleep',
    title: 'Prep the bedroom 30 minutes before sleep',
    shortExplanation:
      'Close bedroom doors early in the evening and wipe bedside surfaces with a damp cloth.',
    category: 'Bedroom',
    secondaryCategories: ['Low-cost solutions'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'bed',
    featuredOnHome: false,
    whyItHelps:
      'You spend 7–8 continuous hours breathing bedroom air; reducing settled dust supports calmer overnight breathing.',
    actionSteps: [
      'Keep bedroom windows shut after 5:30 PM.',
      'Wash pillow covers weekly during winter smog periods.',
      'Avoid burning incense sticks or scented candles indoors.',
    ],
  },
  {
    id: 'hack-children-study',
    title: 'Set up a clean-air study & play corner',
    shortExplanation:
      'Position study desks away from street-facing balconies and rinse hands and face after school.',
    category: 'Children',
    secondaryCategories: ['Bedroom', 'Low-cost solutions'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'child',
    featuredOnHome: false,
    whyItHelps:
      'Children have higher breathing rates per body weight; placing study zones in inner rooms lowers exposure during peak traffic.',
    actionSteps: [
      'Keep backpacks and school shoes near the foyer.',
      'Offer warm water and face rinsing after arriving from school.',
      'Shift active indoor games away from kitchen cooking times.',
    ],
  },
  {
    id: 'hack-door-seal',
    title: 'Seal drafty door & window gaps',
    shortExplanation:
      'Use self-adhesive foam weatherstripping or cotton draft stoppers on street-facing frames.',
    category: 'Low-cost solutions',
    secondaryCategories: ['Ventilation', 'Bedroom'],
    costLabel: 'Low cost (~₹150)',
    costTier: 'low',
    iconKey: 'shield',
    featuredOnHome: false,
    whyItHelps:
      'Perimeter gaps quietly pull in outdoor soot whenever wind shifts or exhaust fans run.',
    actionSteps: [
      'Check main entrance bottom clearance.',
      'Attach foam sealing tape along loose window sashes.',
      'Use a washable fabric draft snake at night.',
    ],
  },
  {
    id: 'hack-steam-lid',
    title: 'Choose low-smoke cooking methods on smog peaks',
    shortExplanation:
      'Favor steaming, pressure cooking, or covered sautéing over open high-flame charring.',
    category: 'Cooking',
    secondaryCategories: ['Low-cost solutions'],
    costLabel: '₹0',
    costTier: 'free',
    iconKey: 'cooking',
    featuredOnHome: false,
    whyItHelps:
      'Limits indoor fine particle spikes when natural cross-ventilation is not recommended.',
    actionSteps: [
      'Keep lids on pans while heating oil or spices.',
      'Rinse range hood grease filters regularly for optimum airflow.',
    ],
  },
];
