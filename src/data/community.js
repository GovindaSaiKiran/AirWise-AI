/**
 * Community pollution report categories with map marker colors and WCAG AA badge text colors.
 * @type {Array<{ id: string, label: string, iconKey: string, color: string, badgeColor: string }>}
 */
export const reportTypes = [
  { id: 'garbage', label: 'Garbage burning', iconKey: 'flame', color: '#DC2626', badgeColor: '#B91C1C' },
  { id: 'construction', label: 'Construction dust', iconKey: 'construction', color: '#D97706', badgeColor: '#B45309' },
  { id: 'traffic', label: 'Heavy traffic', iconKey: 'car', color: '#EA580C', badgeColor: '#C2410C' },
  { id: 'smoke', label: 'Smoke plume', iconKey: 'factory', color: '#7C3AED', badgeColor: '#6D28D9' },
];
