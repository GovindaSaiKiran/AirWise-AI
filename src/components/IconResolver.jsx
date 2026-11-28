import {
  Activity,
  BedDouble,
  Bike,
  Bus,
  Car,
  CheckCircle2,
  Construction,
  Factory,
  Flame,
  Home,
  Leaf,
  Plus,
  ShieldCheck,
  Sparkles,
  User,
  Utensils,
  Wind,
} from 'lucide-react';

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

export function TransportIcon({ iconKey, size = 20 }) {
  if (iconKey === 'bus') return <Bus size={size} />;
  return <Bike size={size} />;
}
