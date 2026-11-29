// WCAG 2.2 AA Color Contrast & Ratio Validator
import { reportTypes } from '../src/data/community.js';

function hexToRgb(hex) {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c
      .split('')
      .map((x) => x + x)
      .join('');
  }
  const num = Number.parseInt(c, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const reportBadgePairs = reportTypes.map(({ id, label, badgeColor, color }) => ({
  name: `report-type-${id} (${label}) on #F5F4EE`,
  fg: badgeColor || color,
  bg: '#F5F4EE',
  min: 4.5,
}));

const colorPairs = [
  // Text on canvases
  { name: 'text-primary on bg-canvas', fg: '#17211d', bg: '#f6f5f0', min: 4.5 },
  { name: 'text-secondary on bg-canvas', fg: '#4c5a54', bg: '#f6f5f0', min: 4.5 },
  { name: 'text-muted on bg-canvas', fg: '#56635d', bg: '#f6f5f0', min: 4.5 },

  // Text on surface
  { name: 'text-primary on bg-surface', fg: '#17211d', bg: '#ffffff', min: 4.5 },
  { name: 'text-secondary on bg-surface', fg: '#4c5a54', bg: '#ffffff', min: 4.5 },
  { name: 'text-muted on bg-surface', fg: '#56635d', bg: '#ffffff', min: 4.5 },

  // Brand
  { name: 'brand-primary on bg-canvas', fg: '#134e4a', bg: '#f6f5f0', min: 4.5 },
  { name: 'brand-primary on bg-surface', fg: '#134e4a', bg: '#ffffff', min: 4.5 },
  { name: 'white on brand-primary', fg: '#ffffff', bg: '#134e4a', min: 4.5 },
  { name: 'brand-primary on brand-soft', fg: '#134e4a', bg: '#e6f4f1', min: 4.5 },

  // Status badges (badge text on badge bg)
  { name: 'status-good on status-good-bg', fg: '#15803d', bg: '#eefaf1', min: 4.5 },
  { name: 'status-moderate on status-moderate-bg', fg: '#b45309', bg: '#fff8eb', min: 4.5 },
  { name: 'status-unhealthy on status-unhealthy-bg', fg: '#b91c1c', bg: '#fef2f2', min: 4.5 },
  { name: 'status-increasing on status-increasing-bg', fg: '#c2410c', bg: '#fff3eb', min: 4.5 },

  // Community report type badges
  ...reportBadgePairs,

  // Sidebar items
  { name: 'text-secondary on bg-sidebar', fg: '#4c5a54', bg: '#fcfcfa', min: 4.5 },
  { name: 'text-muted on bg-sidebar', fg: '#56635d', bg: '#fcfcfa', min: 4.5 },
  { name: 'text-muted on #f0eee7 (sidebar profile)', fg: '#56635d', bg: '#f0eee7', min: 4.5 },

  // Buttons & Non-text UI controls (SC 1.4.11 >= 3:1)
  { name: 'white on brand-accent', fg: '#ffffff', bg: '#0f766e', min: 4.5 },
  { name: 'switch-btn off-state on bg-surface (SC 1.4.11)', fg: '#6b7280', bg: '#ffffff', min: 3.0 },
];

console.info('--- COLOR CONTRAST RATIO AUDIT (WCAG 2.2 AA) ---');
let failed = 0;
colorPairs.forEach(({ name, fg, bg, min }) => {
  const ratio = contrastRatio(fg, bg);
  const pass = ratio >= min;
  if (!pass) failed += 1;
  console.info(`${pass ? 'PASS' : 'FAIL'} [${ratio.toFixed(2)}:1 >= ${min}:1] ${name} (${fg} on ${bg})`);
});

if (failed === 0) {
  console.info('\nALL CHECKED COMBINATIONS PASS WCAG 2.2 AA!');
} else {
  console.error(`\n${failed} COMBINATIONS FAILED WCAG 2.2 AA!`);
  process.exitCode = 1;
}
