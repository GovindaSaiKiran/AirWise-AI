import { getConditions } from './airQualityService';

/**
 * Fetches live temperature, wind speed, and relative humidity via /api/conditions.
 * Preserved as a dedicated adapter export for consumers and service tests.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {AbortSignal} [signal] - Optional cancellation signal.
 * @returns {Promise<{ temperature: number, humidity: number, windSpeed: number, timestamp: string }>} Normalized weather reading.
 */
export async function getWeather(latitude, longitude, signal) {
  const { weather } = await getConditions(latitude, longitude, signal);
  return weather;
}
