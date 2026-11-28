export const AVATAR_PALETTES = [
  { avatarColor: '#0F766E', avatarBg: '#CCFBF1' },
  { avatarColor: '#15803D', avatarBg: '#DCFCE7' },
  { avatarColor: '#B45309', avatarBg: '#FEF3C7' },
  { avatarColor: '#1D4ED8', avatarBg: '#DBEAFE' },
  { avatarColor: '#7C3AED', avatarBg: '#EDE9FE' },
];

export function getAvatarPalette(index) {
  return AVATAR_PALETTES[index % AVATAR_PALETTES.length];
}
