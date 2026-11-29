import {
  Activity,
  BedDouble,
  Bike,
  Bus,
  Car,
  Construction,
  Factory,
  Flame,
  Home,
  Leaf,
  ShieldCheck,
  Sparkles,
  User,
  Utensils,
  Wind,
} from 'lucide-react';

const CATEGORY_ICONS = {
  commute: Bike,
  home: Home,
  fitness: Activity,
  senior: User,
};

const HACK_ICONS = {
  window: Wind,
  cooking: Utensils,
  mop: Sparkles,
  leaf: Leaf,
  bed: BedDouble,
  child: User,
  shield: ShieldCheck,
};

const REPORT_TYPE_ICONS = {
  garbage: Flame,
  construction: Construction,
  traffic: Car,
  smoke: Factory,
};

/**
 * Renders the decorative icon corresponding to a family member guidance category.
 * @param {{ category: string, size?: number }} props - Category key and icon size.
 * @returns {import('react').ReactElement} Decorative icon element.
 */
export function CategoryIcon({ category, size = 16 }) {
  const Icon = CATEGORY_ICONS[category] || Sparkles;
  return <Icon size={size} aria-hidden="true" />;
}

/**
 * Renders the decorative icon corresponding to an indoor air quality hack key.
 * @param {{ iconKey: string, size?: number }} props - Hack icon key and size.
 * @returns {import('react').ReactElement} Decorative icon element.
 */
export function HackIcon({ iconKey, size = 18 }) {
  const Icon = HACK_ICONS[iconKey] || Home;
  return <Icon size={size} aria-hidden="true" />;
}

/**
 * Renders the decorative icon corresponding to a community pollution report category.
 * @param {{ typeId: string, size?: number }} props - Report category ID and size.
 * @returns {import('react').ReactElement} Decorative icon element.
 */
export function ReportTypeIcon({ typeId, size = 16 }) {
  const Icon = REPORT_TYPE_ICONS[typeId] || Factory;
  return <Icon size={size} aria-hidden="true" />;
}

/**
 * Renders a decorative transport mode icon (`bus` or fallback `bike`).
 * @param {{ iconKey: string, size?: number }} props - Transport icon key and size.
 * @returns {import('react').ReactElement} Decorative icon element.
 */
export function TransportIcon({ iconKey, size = 20 }) {
  const Icon = iconKey === 'bus' ? Bus : Bike;
  return <Icon size={size} aria-hidden="true" />;
}
