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

/**
 * Renders the icon corresponding to a family member guidance category.
 * @param {{ category: string, size?: number }} props
 */
export function CategoryIcon({ category, size = 16 }) {
  switch (category) {
    case 'commute':
      return <Bike size={size} />;
    case 'home':
      return <Home size={size} />;
    case 'fitness':
      return <Activity size={size} />;
    case 'senior':
      return <User size={size} />;
    default:
      return <Sparkles size={size} />;
  }
}

/**
 * Renders the icon corresponding to an indoor air quality hack key.
 * @param {{ iconKey: string, size?: number }} props
 */
export function HackIcon({ iconKey, size = 18 }) {
  switch (iconKey) {
    case 'window':
      return <Wind size={size} />;
    case 'cooking':
      return <Utensils size={size} />;
    case 'mop':
      return <Sparkles size={size} />;
    case 'leaf':
      return <Leaf size={size} />;
    case 'bed':
      return <BedDouble size={size} />;
    case 'child':
      return <User size={size} />;
    case 'shield':
      return <ShieldCheck size={size} />;
    default:
      return <Home size={size} />;
  }
}

/**
 * Renders the icon corresponding to a community pollution report category.
 * @param {{ typeId: string, size?: number }} props
 */
export function ReportTypeIcon({ typeId, size = 16 }) {
  switch (typeId) {
    case 'garbage':
      return <Flame size={size} />;
    case 'construction':
      return <Construction size={size} />;
    case 'traffic':
      return <Car size={size} />;
    case 'smoke':
    default:
      return <Factory size={size} />;
  }
}

/**
 * Renders a transport mode icon (`bus` or fallback `bike`).
 * @param {{ iconKey: string, size?: number }} props
 */
export function TransportIcon({ iconKey, size = 20 }) {
  if (iconKey === 'bus') return <Bus size={size} />;
  return <Bike size={size} />;
}
