/**
 * Air Quality status & color mapping helpers.
 * Keeps status thresholds and visual tokens decoupled from UI components.
 */

/**
 * Resolves US AQI severity label, tone key, and accessible color palette for a numeric AQI value.
 * @param {number} aqi - Numeric US AQI value.
 * @returns {{ label: string, tone: string, color: string, bg: string, border: string, text: string }}
 */
export function getAqiMeta(aqi) {
  if (aqi <= 50) {
    return {
      label: 'Good',
      tone: 'good',
      color: '#15803D',
      bg: '#DCFCE7',
      border: '#BBF7D0',
      text: '#14532D',
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Moderate',
      tone: 'moderate',
      color: '#B45309',
      bg: '#FEF3C7',
      border: '#FDE68A',
      text: '#78350F',
    };
  }
  if (aqi <= 150) {
    return {
      label: 'Sensitive Groups',
      tone: 'elevated',
      color: '#C2410C',
      bg: '#FFEDD5',
      border: '#FED7AA',
      text: '#7C2D12',
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Unhealthy',
      tone: 'unhealthy',
      color: '#DC2626',
      bg: '#FEE2E2',
      border: '#FECACA',
      text: '#7F1D1D',
    };
  }
  return {
    label: 'Very Unhealthy',
    tone: 'severe',
    color: '#7E22CE',
    bg: '#F3E8FF',
    border: '#E9D5FF',
    text: '#581C87',
  };
}

/**
 * Clamps and converts a US AQI value to a 0–100 scale bar percentage.
 * @param {number} aqi - Numeric US AQI value.
 * @returns {number} Integer percentage between 0 and 100.
 */
export function getAqiBarPercentage(aqi) {
  const clamped = Math.max(0, Math.min(300, Number(aqi) || 0));
  return Math.round((clamped / 300) * 100);
}

/**
 * Returns styling tokens and tone identifier for a daily timeline slot severity level.
 * @param {string} level - Timeline severity key ('high' | 'better' | 'increasing' | 'moderate').
 * @returns {{ tone: string, dotColor: string, badgeBg: string, badgeText: string, border: string }}
 */
export function getTimelineToneMeta(level) {
  switch (level) {
    case 'high':
      return {
        tone: 'high',
        dotColor: '#DC2626',
        badgeBg: '#FEE2E2',
        badgeText: '#991B1B',
        border: '#FECACA',
      };
    case 'better':
      return {
        tone: 'better',
        dotColor: '#15803D',
        badgeBg: '#DCFCE7',
        badgeText: '#166534',
        border: '#BBF7D0',
      };
    case 'increasing':
      return {
        tone: 'increasing',
        dotColor: '#EA580C',
        badgeBg: '#FFEDD5',
        badgeText: '#9A3412',
        border: '#FED7AA',
      };
    case 'moderate':
    default:
      return {
        tone: 'moderate',
        dotColor: '#D97706',
        badgeBg: '#FEF3C7',
        badgeText: '#92400E',
        border: '#FDE68A',
      };
  }
}

/**
 * Resolves the display label for the dominant air pollutant from telemetry.
 * @param {{ mainPollutant?: string, pm25?: number | null } | null | undefined} airQuality - Air quality payload.
 * @returns {string} Dominant pollutant label or 'N/A'.
 */
export function formatMainPollutant(airQuality) {
  if (airQuality?.mainPollutant) return airQuality.mainPollutant;
  return airQuality?.pm25 != null ? 'PM2.5' : 'N/A';
}
