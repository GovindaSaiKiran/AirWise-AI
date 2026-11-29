const AVATAR_PALETTES = [
  { avatarColor: '#0F766E', avatarBg: '#CCFBF1' },
  { avatarColor: '#15803D', avatarBg: '#DCFCE7' },
  { avatarColor: '#B45309', avatarBg: '#FEF3C7' },
  { avatarColor: '#1D4ED8', avatarBg: '#DBEAFE' },
  { avatarColor: '#7C3AED', avatarBg: '#EDE9FE' },
];

/**
 * Selects an accessible avatar foreground/background color pair by member index.
 * @param {number} index - Zero-based family member index.
 * @returns {{ avatarColor: string, avatarBg: string }} Accessible color pair.
 */
export function getAvatarPalette(index) {
  return AVATAR_PALETTES[index % AVATAR_PALETTES.length];
}

/**
 * Extracts a safe uppercase initial from a household member's display name.
 * @param {string | undefined | null} name - Member name.
 * @returns {string} Single uppercase character or '?' fallback.
 */
export function getMemberInitial(name) {
  const trimmed = String(name || '').trim();
  return trimmed ? trimmed.slice(0, 1).toUpperCase() : '?';
}
